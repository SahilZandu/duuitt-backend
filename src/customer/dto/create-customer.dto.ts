import {
  IsString,
  IsOptional,
  IsPhoneNumber,
  IsDate,
  IsEmail,
  IsNumber,
  Length,
  IsObject,
  IsNotEmpty
} from 'class-validator';

export class CreateCustomerDto {
  @IsString()
  @IsOptional()
  phone?: string;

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
  
  @IsNotEmpty()
  @IsObject()
  current_location:{lat:string,long:string}

  @IsOptional({ message: 'Password cannot be empty' })
  @IsString({ message: 'Password must be a string' })
  @Length(6, 50)
  password?: string;
}
