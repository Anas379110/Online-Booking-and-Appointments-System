import {Body, Controller, Headers, HttpCode, Param, Post} from '@nestjs/common';
import {Role} from '@prisma/client';
import {CurrentUser} from '../identity/current-user.decorator';
import {AuthUser} from '../identity/jwt-auth.guard';
import {Public} from '../identity/public.decorator';
import {Roles} from '../identity/roles.decorator';
import {PaymentsService} from './payments.service';
import {RefundDto} from './dto';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  /**
   * Webhook receiver. Public route: providers cannot carry a user JWT.
   * Authenticity comes from the provider signature check inside the service.
   * Idempotent via the WebhookEvent externalId unique constraint.
   */
  @Public()
  @Post('webhook')
  @HttpCode(200)
  webhook(@Headers('x-webhook-signature') signature: string | undefined, @Body() body: Record<string, unknown>) {
    return this.payments.handleWebhook(signature, body);
  }

  @Post('bookings/:bookingId/pay')
  pay(@CurrentUser() user: AuthUser, @Param('bookingId') bookingId: string) {
    // Simulated provider: marks the payment paid and confirms the booking.
    return this.payments.payBooking(user, bookingId);
  }

  @Roles(Role.ADMIN)
  @Post('bookings/:bookingId/refund')
  refund(@Param('bookingId') bookingId: string, @Body() dto: RefundDto) {
    return this.payments.refund(bookingId, dto.reason ?? 'manual refund');
  }
}
