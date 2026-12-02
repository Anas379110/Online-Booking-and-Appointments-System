import {createHmac, timingSafeEqual} from 'crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {BookingStatus, NotificationChannel, PaymentProvider, PaymentStatus, Prisma, Role} from '@prisma/client';
import {AuthUser} from '../identity/jwt-auth.guard';
import {NotificationsService} from '../notifications/notifications.service';
import {PrismaService} from '../prisma/prisma.service';

/**
 * Payments adapter. The active provider is chosen by PAYMENTS_PROVIDER
 * (default SIMULATED). The simulated provider completes charges in-process so
 * the full booking flow works without external accounts; a Stripe adapter can
 * implement the same surface (pay, refund, webhook) when real keys exist.
 */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly notifications: NotificationsService,
  ) {}

  activeProvider(): PaymentProvider {
    const requested = (this.config.get<string>('PAYMENTS_PROVIDER') ?? 'SIMULATED').toUpperCase();
    if (requested === 'STRIPE') {
      if (!this.config.get<string>('STRIPE_SECRET_KEY')) {
        this.logger.warn('PAYMENTS_PROVIDER=stripe but STRIPE_SECRET_KEY is not set; falling back to SIMULATED');
        return PaymentProvider.SIMULATED;
      }
      return PaymentProvider.STRIPE;
    }
    return PaymentProvider.SIMULATED;
  }

  async payBooking(user: AuthUser, bookingId: string) {
    const payment = await this.prisma.payment.findUnique({where: {bookingId}, include: {booking: true}});
    if (!payment) throw new NotFoundException('payment not found');
    if (payment.booking.customerId !== user.id && user.role !== Role.ADMIN) throw new ForbiddenException();
    if (payment.status === PaymentStatus.PAID) return payment; // idempotent retry
    if (payment.status !== PaymentStatus.REQUIRES_PAYMENT) {
      throw new ConflictException(`payment cannot be charged from status ${payment.status}`);
    }
    const provider = this.activeProvider();
    if (provider !== PaymentProvider.SIMULATED) {
      throw new BadRequestException('live provider charges are not enabled in this deployment');
    }
    return this.markPaid(payment.id);
  }

  async markPaid(paymentId: string) {
    const payment = await this.prisma.payment.update({
      where: {id: paymentId},
      data: {status: PaymentStatus.PAID, providerRef: `sim_${paymentId}`},
      include: {booking: {include: {service: true}}},
    });
    await this.prisma.booking.update({where: {id: payment.bookingId}, data: {status: BookingStatus.CONFIRMED}});
    await this.notifications.send(payment.booking.customerId, NotificationChannel.EMAIL, 'booking.confirmed', {
      bookingId: payment.bookingId,
      service: payment.booking.service.name,
      startsAt: payment.booking.startsAt.toISOString(),
    });
    return payment;
  }

  async refundIfPaid(bookingId: string, reason: string) {
    const payment = await this.prisma.payment.findUnique({where: {bookingId}});
    if (!payment || payment.status !== PaymentStatus.PAID) return null;
    return this.refund(bookingId, reason);
  }

  async refund(bookingId: string, reason: string) {
    const payment = await this.prisma.payment.findUnique({where: {bookingId}, include: {booking: true}});
    if (!payment) throw new NotFoundException('payment not found');
    if (payment.status === PaymentStatus.REFUNDED) return payment; // idempotent
    if (payment.status !== PaymentStatus.PAID) throw new ConflictException('only paid payments can be refunded');
    const updated = await this.prisma.payment.update({
      where: {id: payment.id},
      data: {status: PaymentStatus.REFUNDED},
    });
    await this.notifications.send(payment.booking.customerId, NotificationChannel.EMAIL, 'payment.refunded', {
      bookingId,
      amountCents: payment.amountCents,
      currency: payment.currency,
      reason,
    });
    return updated;
  }

  /**
   * Webhook entry point. When WEBHOOK_SECRET is configured the
   * x-webhook-signature header must be its HMAC-SHA256 of the raw JSON body;
   * without a secret (local dev / simulated provider) events are accepted and
   * recorded. Idempotent: externalId is unique on WebhookEvent, so a replayed
   * delivery is acknowledged without reprocessing.
   */
  async handleWebhook(signature: string | undefined, body: Record<string, unknown>) {
    const secret = this.config.get<string>('WEBHOOK_SECRET');
    if (secret) {
      const expected = createHmac('sha256', secret).update(JSON.stringify(body)).digest('hex');
      const ok = signature && signature.length === expected.length && timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
      if (!ok) throw new UnauthorizedException('invalid webhook signature');
    }
    const externalId = String(body.id ?? '');
    const type = String(body.type ?? '');
    if (!externalId || !type) throw new BadRequestException('webhook event needs id and type');

    try {
      await this.prisma.webhookEvent.create({
        data: {provider: this.activeProvider(), externalId, eventType: type, payload: body as Prisma.InputJsonValue},
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return {received: true, duplicate: true};
      }
      throw error;
    }

    if (type === 'payment.refunded') {
      const bookingId = String((body.data as Record<string, unknown> | undefined)?.bookingId ?? '');
      if (bookingId) await this.refund(bookingId, 'provider refund webhook');
    } else if (type === 'payment.failed') {
      const bookingId = String((body.data as Record<string, unknown> | undefined)?.bookingId ?? '');
      if (bookingId) {
        await this.prisma.payment.updateMany({where: {bookingId, status: PaymentStatus.REQUIRES_PAYMENT}, data: {status: PaymentStatus.FAILED}});
      }
    }
    return {received: true, duplicate: false};
  }
}
