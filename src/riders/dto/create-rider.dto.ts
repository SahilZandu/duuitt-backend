import {
  IsString,
  IsEmail,
  IsDateString,
  IsBoolean,
  IsInt,
  Length,
  IsOptional,
  IsObject,
  IsNotEmpty
} from 'class-validator';

export class CreateRiderDto {
  @IsString()
  @IsOptional()
  phone?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsOptional({ message: 'Password cannot be empty' })
  @IsString({ message: 'Password must be a string' })
  @Length(6, 50)
  password?: string;

  @IsInt()
  @IsOptional()
  otp?: number;

  @IsBoolean()
  @IsOptional()
  isOtpVerified?: boolean;

  @IsString()
  @IsOptional()
  firstName?: string;

  @IsBoolean()
  @IsOptional()
  isOnline?: string;

  @IsString()
  @IsOptional()
  lastName?: string;

  @IsDateString()
  @IsOptional()
  birthDate?: string;

  @IsNotEmpty()
  @IsObject()
  current_location:{lat:string,long:string}
}
