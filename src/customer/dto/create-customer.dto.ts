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
  Length,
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

  @IsOptional()
  @IsUUID('4', { message: 'Invalid order ID' })
  orderId?: string;

  @IsOptional()
  @IsBoolean({ message: 'Request new password change must be a boolean value' })
  requestNewPasswordChange?: boolean;

  @IsOptional()
  @IsString({ message: 'Password must be a string' })
  @IsNotEmpty({ message: 'Password cannot be empty' })
  @Length(6, 50)
  password?: string;
}
