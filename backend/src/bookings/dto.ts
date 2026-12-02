import {IsDateString, IsIn, IsOptional, IsString, Length} from 'class-validator';
import {BookingStatus} from '@prisma/client';

export class CreateBookingDto {
  @IsString() serviceId!: string;
  @IsString() staffId!: string;
  @IsDateString() startsAt!: string;
  @IsOptional() @IsString() @Length(0, 1000) notes?: string;
}

export class RescheduleDto {
  @IsDateString() startsAt!: string;
}

export class UpdateStatusDto {
  @IsIn([BookingStatus.CONFIRMED, BookingStatus.CANCELLED, BookingStatus.COMPLETED, BookingStatus.NO_SHOW])
  status!: BookingStatus;
}
