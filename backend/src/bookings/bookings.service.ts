import {BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException} from '@nestjs/common';
import {BookingStatus, NotificationChannel, PaymentProvider, PaymentStatus, Prisma, Role} from '@prisma/client';
import {AuthUser} from '../identity/jwt-auth.guard';
import {NotificationsService} from '../notifications/notifications.service';
import {PaymentsService} from '../payments/payments.service';
import {PrismaService} from '../prisma/prisma.service';
import {CreateBookingDto} from './dto';

const ACTIVE_STATUSES: BookingStatus[] = [BookingStatus.PENDING, BookingStatus.CONFIRMED];

const INCLUDE = {
  service: true,
  staff: true,
  customer: {select: {id: true, email: true, name: true}},
  payment: true,
} satisfies Prisma.BookingInclude;

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly payments: PaymentsService,
  ) {}

  /**
   * Create a booking inside a serializable transaction: verify the slot is
   * inside the staff member's working hours for that weekday, outside any
   * time-off, and not overlapping another active booking (with the service
   * buffer applied). Serializable isolation makes a concurrent double-booking
   * fail instead of silently overlapping.
   */
  async create(customerId: string, dto: CreateBookingDto) {
    const startsAt = new Date(dto.startsAt);
    if (Number.isNaN(startsAt.getTime())) throw new BadRequestException('invalid startsAt');
    if (startsAt.getTime() <= Date.now()) throw new BadRequestException('cannot book in the past');

    const booking = await this.prisma.$transaction(
      async (tx) => {
        const service = await tx.service.findFirst({where: {id: dto.serviceId, active: true}});
        if (!service) throw new NotFoundException('service not found');
        const staff = await tx.staff.findFirst({where: {id: dto.staffId, active: true}});
        if (!staff) throw new NotFoundException('staff not found');

        const endsAt = new Date(startsAt.getTime() + service.durationMin * 60_000);
        await this.assertSlotFree(tx, dto.staffId, startsAt, endsAt, service.durationMin, service.bufferMin);

        const created = await tx.booking.create({
          data: {
            customerId,
            serviceId: service.id,
            staffId: staff.id,
            startsAt,
            endsAt,
            status: BookingStatus.PENDING,
            notes: dto.notes,
            currency: service.currency,
            priceCents: service.priceCents,
          },
          include: INCLUDE,
        });
        const provider: PaymentProvider = this.payments.activeProvider();
        await tx.payment.create({
          data: {
            bookingId: created.id,
            provider,
            status: service.priceCents === 0 ? PaymentStatus.PAID : PaymentStatus.REQUIRES_PAYMENT,
            amountCents: service.priceCents,
            currency: service.currency,
          },
        });
        await tx.auditLog.create({
          data: {actorId: customerId, action: 'booking.create', entity: 'booking', entityId: created.id, meta: {startsAt}},
        });
        return created;
      },
      {isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 5000, timeout: 10000},
    );

    const full = await this.prisma.booking.findUniqueOrThrow({where: {id: booking.id}, include: INCLUDE});
    if (full.priceCents === 0) {
      return this.confirmAfterPayment(full.id);
    }
    await this.notifications.send(full.customerId, NotificationChannel.EMAIL, 'booking.created', {
      bookingId: full.id,
      service: full.service.name,
      startsAt: full.startsAt.toISOString(),
    });
    return full;
  }

  /** Shared by the free-booking path and the payments service after payment. */
  async confirmAfterPayment(bookingId: string) {
    const booking = await this.prisma.booking.update({
      where: {id: bookingId},
      data: {status: BookingStatus.CONFIRMED},
      include: INCLUDE,
    });
    await this.notifications.send(booking.customerId, NotificationChannel.EMAIL, 'booking.confirmed', {
      bookingId: booking.id,
      service: booking.service.name,
      startsAt: booking.startsAt.toISOString(),
    });
    return booking;
  }

  mine(customerId: string) {
    return this.prisma.booking.findMany({where: {customerId}, include: INCLUDE, orderBy: {startsAt: 'desc'}});
  }

  async detail(user: AuthUser, id: string) {
    const booking = await this.prisma.booking.findUnique({where: {id}, include: INCLUDE});
    if (!booking) throw new NotFoundException('booking not found');
    if (booking.customerId !== user.id && user.role !== Role.ADMIN) throw new ForbiddenException();
    return booking;
  }

  async cancel(user: AuthUser, id: string) {
    const booking = await this.detail(user, id);
    if (booking.status === BookingStatus.CANCELLED || booking.status === BookingStatus.COMPLETED) {
      throw new ConflictException('booking already closed');
    }
    const updated = await this.prisma.booking.update({where: {id}, data: {status: BookingStatus.CANCELLED, cancelledAt: new Date(), cancelReason: user.role === 'ADMIN' ? 'cancelled by admin' : 'cancelled by customer'}, include: INCLUDE});
    await this.payments.refundIfPaid(updated.id, 'booking cancelled');
    await this.notifications.send(booking.customerId, NotificationChannel.EMAIL, 'booking.cancelled', {
      bookingId: id,
      service: booking.service.name,
    });
    await this.prisma.auditLog.create({
      data: {actorId: user.id, action: 'booking.cancel', entity: 'booking', entityId: id},
    });
    return updated;
  }

  async reschedule(user: AuthUser, id: string, startsAtRaw: string) {
    const booking = await this.detail(user, id);
    if (booking.customerId !== user.id) throw new ForbiddenException('only the customer can reschedule');
    if (booking.status !== BookingStatus.PENDING && booking.status !== BookingStatus.CONFIRMED) {
      throw new ConflictException('booking cannot be rescheduled in its current state');
    }
    const startsAt = new Date(startsAtRaw);
    if (Number.isNaN(startsAt.getTime())) throw new BadRequestException('invalid startsAt');
    if (startsAt.getTime() <= Date.now()) throw new BadRequestException('cannot move a booking into the past');

    const updated = await this.prisma.$transaction(
      async (tx) => {
        const service = await tx.service.findUniqueOrThrow({where: {id: booking.serviceId}});
        const endsAt = new Date(startsAt.getTime() + service.durationMin * 60_000);
        await this.assertSlotFree(tx, booking.staffId, startsAt, endsAt, service.durationMin, service.bufferMin, booking.id);
        const saved = await tx.booking.update({where: {id}, data: {startsAt, endsAt}, include: INCLUDE});
        await tx.auditLog.create({
          data: {actorId: user.id, action: 'booking.reschedule', entity: 'booking', entityId: id, meta: {startsAt}},
        });
        return saved;
      },
      {isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 5000, timeout: 10000},
    );
    await this.notifications.send(booking.customerId, NotificationChannel.EMAIL, 'booking.rescheduled', {
      bookingId: id,
      service: booking.service.name,
      startsAt: startsAt.toISOString(),
    });
    return updated;
  }

  listAll(status?: BookingStatus) {
    return this.prisma.booking.findMany({
      where: status ? {status} : undefined,
      include: INCLUDE,
      orderBy: {startsAt: 'desc'},
      take: 200,
    });
  }

  async setStatus(actorId: string, id: string, status: BookingStatus) {
    const booking = await this.prisma.booking.findUnique({where: {id}});
    if (!booking) throw new NotFoundException('booking not found');
    const updated = await this.prisma.booking.update({where: {id}, data: {status}, include: INCLUDE});
    if (status === BookingStatus.CANCELLED) {
      await this.payments.refundIfPaid(id, 'cancelled by admin');
    }
    await this.notifications.send(updated.customerId, NotificationChannel.EMAIL, `booking.${status.toLowerCase()}`, {
      bookingId: id,
      service: updated.service.name,
    });
    await this.prisma.auditLog.create({
      data: {actorId, action: `booking.status.${status.toLowerCase()}`, entity: 'booking', entityId: id},
    });
    return updated;
  }

  private async assertSlotFree(
    tx: Prisma.TransactionClient,
    staffId: string,
    startsAt: Date,
    endsAt: Date,
    durationMin: number,
    bufferMin: number,
    excludeBookingId?: string,
  ) {
    const dayStart = new Date(startsAt);
    dayStart.setUTCHours(0, 0, 0, 0);
    if (endsAt.getTime() > dayStart.getTime() + 24 * 60 * 60_000) {
      throw new BadRequestException('booking must fit inside a single UTC day');
    }
    const dayOfWeek = startsAt.getUTCDay();
    const hours = await tx.workingHours.findMany({where: {staffId, dayOfWeek}});
    const startMin = startsAt.getUTCHours() * 60 + startsAt.getUTCMinutes();
    const endMin = startMin + durationMin;
    const inWindow = hours.some((h) => startMin >= h.startMin && endMin <= h.endMin);
    if (!inWindow) throw new ConflictException('slot is outside staff working hours');

    const bufferedEnd = new Date(endsAt.getTime() + bufferMin * 60_000);
    const [timeOffClash, bookingClash] = await Promise.all([
      tx.timeOff.findFirst({where: {staffId, startsAt: {lt: bufferedEnd}, endsAt: {gt: startsAt}}}),
      tx.booking.findFirst({
        where: {
          staffId,
          status: {in: ACTIVE_STATUSES},
          id: excludeBookingId ? {not: excludeBookingId} : undefined,
          startsAt: {lt: bufferedEnd},
          endsAt: {gt: startsAt},
        },
      }),
    ]);
    if (timeOffClash) throw new ConflictException('staff is off during that slot');
    if (bookingClash) throw new ConflictException('slot already taken');
  }
}
