import {
  IsString,
  IsEmail,
  IsNotEmpty,
  IsDateString,
  IsBoolean,
  IsInt,
  Length,
  IsOptional,
} from 'class-validator';

export class CreateRiderDto {
  @IsString()
  @IsNotEmpty()
  @Length(10, 15)
  phone: string;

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

  @IsString()
  @IsOptional()
  lastName?: string;

  @IsDateString()
  @IsOptional()
  birthDate?: string;
}
