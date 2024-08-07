import {
  IsString,
  IsOptional,
  IsPhoneNumber,
  IsDate,
  IsUUID,
  IsBoolean,
  IsNotEmpty,
  IsEmail,
  IsNumber,
} from 'class-validator';

export class CreateCustomerDto {
  @IsPhoneNumber(null, { message: 'Invalid phone number' })
  phone: string;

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
  password?: string;


}
