import {IsEnum, IsInt, IsString, Length, Matches, Min} from 'class-validator';
import {BillingInterval} from '@prisma/client';

export class CreatePlanDto {
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  slug!: string;

  @IsString() @Length(2, 120) name!: string;
  @IsString() @Length(2, 120) nameAr!: string;
  @IsInt() @Min(0) priceCents!: number;
  @IsEnum(BillingInterval) interval!: BillingInterval;
  @IsInt() @Min(1) visitsPerMonth!: number;
}
