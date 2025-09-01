import { Transform } from 'class-transformer';
import {
  IsString,
  IsOptional,
  IsDate,
  IsEmail,
  IsNumber,
  Length,
  IsIn,
} from 'class-validator';

export class CreateCustomerDto {
  @IsNumber()
  @IsOptional()
  phone?: number;

  @IsOptional()
  @IsNumber()
  otp?: number;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  token?: string;

  @IsOptional()
  @IsDate()
  lastLogin?: Date;

  @IsOptional({ message: 'Password cannot be empty' })
  @IsString({ message: 'Password must be a string' })
  @Length(6, 50)
  password?: string | null;

  @IsOptional()
  geo_location: { lat: string; lng: string };

  @IsOptional()
  device_id?: string;

  @IsOptional()
  fcm_token?: string;

  @IsOptional()
  @IsIn(['male', 'female', 'others'])
  @Transform(({ value }) => (value === '' ? null : value)) // ✅ Fix: empty string → null
  gender?: string | null;
}
