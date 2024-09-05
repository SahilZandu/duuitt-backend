import {
  IsString,
  IsEmail,
  IsDateString,
  IsBoolean,
  IsInt,
  Length,
  IsOptional,
  IsObject,
  IsNumber,
  IsNotEmpty,
  Validate
} from 'class-validator';
import { GlobalValidation } from '../../common/validations/validations';
export class CreateRiderDto {
  @IsOptional()
  @Validate(GlobalValidation, ['IsNumber'], {
    message: "Phone number should be in number",
  })
  phone?: number;
  @IsOptional()
  @Validate(GlobalValidation,['IsEmail'],{message:"Email format is wrong"})
  email?: string;

  @IsOptional({ message: 'Password cannot be empty' })
  @IsString({ message: 'Password must be a string' })
  @Length(6, 50)
  password?: string;

  @IsInt()
  @IsOptional()
  otp?: number;
  
  @IsOptional() 
  @IsBoolean()
  isOtpVerified?: boolean;

  @IsOptional()
  @IsString()
  firstName?: string;

  @IsOptional()
  @IsBoolean()
  isOnline?: boolean;

  @IsString()
  @IsOptional()
  lastName?: string;

  @IsDateString()
  @IsOptional()
  birthDate?: string;

  @IsOptional()
  @IsObject()
  current_location?:{lat:string,long:string}
}
