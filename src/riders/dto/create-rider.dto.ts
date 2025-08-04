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
  Validate,
  IsEnum,
  IsIn,
} from 'class-validator';
import { GlobalValidation } from '../../common/validations/validations';
export class CreateRiderDto {
  @IsOptional()
  @Validate(GlobalValidation, ['IsNumber'], {
    message: 'Phone number should be in number',
  })
  phone?: number;
  @IsOptional()
  @Validate(GlobalValidation, ['IsEmail'], { message: 'Email format is wrong' })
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
  is_otp_verified?: boolean;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsBoolean()
  is_online?: boolean = true;

  @IsDateString()
  @IsOptional()
  date_of_birth?: string;

  @IsOptional()
  @IsObject()
  current_location?: { lat: string; long: string };

  @IsEnum(['available', 'occupied'], {
    message: 'availability_status can be available,occupied',
  })
  availability_status: string = 'available';

  @IsOptional()
  geo_location: { lat: string; lng: string };

  @IsOptional()
  @IsBoolean()
  is_deleted: boolean = false;

  @IsOptional()
  rating: number = 0;

  @IsOptional()
  @IsEnum(['bike', 'scooty'])
  vehical_type?: string;

  @IsOptional()
  vehical_number?: string;

  @IsOptional()
  @IsBoolean()
  is_profile_completed?: boolean;

  @IsOptional()
  device_id?: string;

  @IsOptional()
  fcm_token?: string;

  @IsOptional()
  @IsIn(['male', 'female', 'others'])
  gender?: string | null;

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
