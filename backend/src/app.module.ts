import {Module} from '@nestjs/common';
import {ConfigModule} from '@nestjs/config';
import {ThrottlerGuard, ThrottlerModule} from '@nestjs/throttler';
import {APP_GUARD} from '@nestjs/core';
import {AdminModule} from './admin/admin.module';
import {AvailabilityModule} from './availability/availability.module';
import {BookingsModule} from './bookings/bookings.module';
import {HealthModule} from './health/health.module';
import {IdentityModule} from './identity/identity.module';
import {JwtAuthGuard} from './identity/jwt-auth.guard';
import {RolesGuard} from './identity/roles.guard';
import {MembershipsModule} from './memberships/memberships.module';
import {NotificationsModule} from './notifications/notifications.module';
import {PaymentsModule} from './payments/payments.module';
import {PrismaModule} from './prisma/prisma.module';
import {ServicesModule} from './services/services.module';
import {StaffModule} from './staff/staff.module';

@Module({
  imports: [
    ConfigModule.forRoot({isGlobal: true}),
    ThrottlerModule.forRoot([{ttl: 60_000, limit: 120}]),
    PrismaModule,
    IdentityModule,
    HealthModule,
    ServicesModule,
    StaffModule,
    AvailabilityModule,
    BookingsModule,
    PaymentsModule,
    NotificationsModule,
    MembershipsModule,
    AdminModule,
  ],
  providers: [
    {provide: APP_GUARD, useClass: ThrottlerGuard},
    {provide: APP_GUARD, useClass: JwtAuthGuard},
    {provide: APP_GUARD, useClass: RolesGuard},
  ],
})
export class AppModule {}
