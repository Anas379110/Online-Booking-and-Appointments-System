import {Body, Controller, Get, Param, Post, Query} from '@nestjs/common';
import {BookingStatus, Role} from '@prisma/client';
import {CurrentUser} from '../identity/current-user.decorator';
import {AuthUser} from '../identity/jwt-auth.guard';
import {Roles} from '../identity/roles.decorator';
import {BookingsService} from './bookings.service';
import {CreateBookingDto, RescheduleDto, UpdateStatusDto} from './dto';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateBookingDto) {
    return this.bookings.create(user.id, dto);
  }

  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.bookings.mine(user.id);
  }

  @Get(':id')
  detail(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.detail(user, id);
  }

  @Post(':id/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.cancel(user, id);
  }

  @Post(':id/reschedule')
  reschedule(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: RescheduleDto) {
    return this.bookings.reschedule(user, id, dto.startsAt);
  }

  @Roles(Role.ADMIN)
  @Get('admin/all')
  listAll(@Query('status') status?: BookingStatus) {
    return this.bookings.listAll(status);
  }

  @Roles(Role.ADMIN)
  @Post(':id/status')
  setStatus(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateStatusDto) {
    return this.bookings.setStatus(user.id, id, dto.status);
  }
}
