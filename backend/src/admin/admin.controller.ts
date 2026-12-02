import {Controller, Get} from '@nestjs/common';
import {BookingStatus, Role} from '@prisma/client';
import {Roles} from '../identity/roles.decorator';
import {PrismaService} from '../prisma/prisma.service';

@Controller('admin')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Roles(Role.ADMIN)
  @Get('overview')
  async overview() {
    const dayStart = new Date();
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60_000);
    const [bookingsToday, upcoming, customers, services, staff, revenue] = await Promise.all([
      this.prisma.booking.count({where: {startsAt: {gte: dayStart, lt: dayEnd}, status: {in: [BookingStatus.PENDING, BookingStatus.CONFIRMED]}}}),
      this.prisma.booking.count({where: {startsAt: {gte: new Date()}, status: {in: [BookingStatus.PENDING, BookingStatus.CONFIRMED]}}}),
      this.prisma.user.count({where: {role: Role.CUSTOMER}}),
      this.prisma.service.count({where: {active: true}}),
      this.prisma.staff.count({where: {active: true}}),
      this.prisma.payment.aggregate({_sum: {amountCents: true}, where: {status: 'PAID'}}),
    ]);
    return {bookingsToday, upcoming, customers, services, staff, paidCents: revenue._sum.amountCents ?? 0};
  }
}
