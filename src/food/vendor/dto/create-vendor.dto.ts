import {
  IsString,
  IsOptional,
  IsDate,
  IsEmail,
  IsNumber,
  Length,
  IsArray,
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
}
