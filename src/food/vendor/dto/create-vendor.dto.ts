import {
  IsString,
  IsOptional,
  IsDate,
  IsEmail,
  IsNumber,
  Length,
  IsArray,
  IsBoolean,
  IsDateString,
} from 'class-validator';
export class CreateVendorDto {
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
  password?: string;

  @IsOptional()
  geo_location: { lat: string; lng: string };

  @IsOptional()
  device_id: string;

  @IsOptional()
  fcm_token: string;

  @IsArray()
  @IsOptional()
  permissions: {
    id: number;
    name: string;
    active: boolean;
  }[];

  @IsOptional()
  role: string;

  @IsOptional()
  @IsBoolean()
  is_blocked?: boolean;

  @IsOptional()
  @IsString()
  blocked_reason?: string;

  @IsOptional()
  @IsBoolean()
  is_suspended?: boolean;

  @IsOptional()
  @IsDateString()
  suspended_until?: string;

  @IsOptional()
  @IsString()
  suspended_reason?: string;
}
