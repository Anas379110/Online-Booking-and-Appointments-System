import {Type} from 'class-transformer';
import {ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsInt, IsOptional, IsString, Length, Max, Min, ValidateNested} from 'class-validator';

export class CreateStaffDto {
  @IsString() @Length(2, 120) name!: string;
  @IsString() @Length(2, 120) nameAr!: string;
  @IsString() @Length(2, 120) title!: string;
  @IsString() @Length(2, 120) titleAr!: string;
  @IsOptional() @IsString() @Length(0, 2000) bio?: string;
  @IsOptional() @IsString() @Length(0, 2000) bioAr?: string;
}

export class UpdateStaffDto {
  @IsOptional() @IsString() @Length(2, 120) name?: string;
  @IsOptional() @IsString() @Length(2, 120) nameAr?: string;
  @IsOptional() @IsString() @Length(2, 120) title?: string;
  @IsOptional() @IsString() @Length(2, 120) titleAr?: string;
  @IsOptional() @IsString() @Length(0, 2000) bio?: string;
  @IsOptional() @IsString() @Length(0, 2000) bioAr?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class WorkingHourEntryDto {
  @IsInt() @Min(0) @Max(6) dayOfWeek!: number;
  @IsInt() @Min(0) @Max(1439) startMin!: number;
  @IsInt() @Min(1) @Max(1440) endMin!: number;
}

export class WorkingHoursDto {
  @IsArray()
  @ArrayMaxSize(21)
  @ValidateNested({each: true})
  @Type(() => WorkingHourEntryDto)
  hours!: WorkingHourEntryDto[];
}

export class CreateTimeOffDto {
  @IsDateString() startsAt!: string;
  @IsDateString() endsAt!: string;
  @IsOptional() @IsString() @Length(0, 200) reason?: string;
}
