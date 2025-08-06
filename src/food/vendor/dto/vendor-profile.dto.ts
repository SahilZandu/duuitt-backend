import { GlobalValidation } from 'src/common/validations/validations';
import {
  Validate,
  IsOptional,
  Length,
  ValidateIf,
  IsEnum,
  IsNumberString,
  IsDateString,
  ValidateNested,
  IsString,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { LocationDto } from './location.dto';
export class VendorProfileDto {
  @IsOptional()
  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'Vendor name is required',
  })
  name: string;

  @IsOptional()
  @Validate(GlobalValidation, ['IsEmail'], {
    message: 'Email format is incorrect',
  })
  email: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @Validate(GlobalValidation, ['IsNumber'], {
    message: 'Phone number should be in number',
  })
  phone: number;

  @IsOptional()
  @IsDateString({}, { message: 'Invalid date format' })
  date_of_birth: string;

  @IsOptional()
  @IsEnum(['male', 'female', 'others'], {
    message: 'Gender should be in male, female or others',
  })
  gender: string;

  @IsOptional()
  profile_pic?: string;

  @IsOptional()
  is_active: boolean;

  @IsOptional()
  restaurant_name: string;

  @IsOptional()
  password: string;

  @IsOptional()
  @IsDateString({}, { message: 'Invalid founding date format' })
  date_of_founding: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => LocationDto)
  location?: LocationDto;
}
