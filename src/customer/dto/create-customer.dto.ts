import {
  IsString,
  IsOptional,
  IsPhoneNumber,
  IsDate,
  IsEmail,
  IsNumber,
  Length,
} from 'class-validator';

export class CreateCustomerDto {
  @IsPhoneNumber(null, { message: 'Invalid phone number' })
  @Length(10, 15)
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
  @Length(6, 50)
  password?: string;
}
