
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
    geo_location:{"lat":string,"lng":string}
}
