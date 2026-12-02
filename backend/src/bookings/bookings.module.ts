import {Module} from '@nestjs/common';
import {NotificationsModule} from '../notifications/notifications.module';
import {PaymentsModule} from '../payments/payments.module';
import {BookingsController} from './bookings.controller';
import {BookingsService} from './bookings.service';

@Module({imports: [NotificationsModule, PaymentsModule], controllers: [BookingsController], providers: [BookingsService]})
export class BookingsModule {}
