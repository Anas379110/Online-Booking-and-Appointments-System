import {IsBoolean, IsInt, IsOptional, IsString, Length, Matches, Min} from 'class-validator';

export class CreateServiceDto {
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  slug!: string;

  @IsString() @Length(2, 120) name!: string;
  @IsString() @Length(2, 120) nameAr!: string;
  @IsString() @Length(2, 2000) description!: string;
  @IsString() @Length(2, 2000) descriptionAr!: string;
  @IsInt() @Min(5) durationMin!: number;
  @IsOptional() @IsInt() @Min(0) bufferMin?: number;
  @IsInt() @Min(0) priceCents!: number;
  @IsOptional() @IsString() @Length(3, 3) currency?: string;
}

export class UpdateServiceDto {
  @IsOptional() @IsString() @Length(2, 120) name?: string;
  @IsOptional() @IsString() @Length(2, 120) nameAr?: string;
  @IsOptional() @IsString() @Length(2, 2000) description?: string;
  @IsOptional() @IsString() @Length(2, 2000) descriptionAr?: string;
  @IsOptional() @IsInt() @Min(5) durationMin?: number;
  @IsOptional() @IsInt() @Min(0) bufferMin?: number;
  @IsOptional() @IsInt() @Min(0) priceCents?: number;
  @IsOptional() @IsBoolean() active?: boolean;
}
