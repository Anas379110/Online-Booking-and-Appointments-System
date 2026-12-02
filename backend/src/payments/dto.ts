import {IsOptional, IsString, Length} from 'class-validator';

export class RefundDto {
  @IsOptional() @IsString() @Length(0, 200) reason?: string;
}
