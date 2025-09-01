import { GlobalValidation } from '../../common/validations/validations';
import {
  Validate,
  IsOptional,
  Length,
  ValidateIf,
  IsEnum,
  IsNumberString,
} from 'class-validator';
import { Transform } from 'class-transformer';
export class CustomerProfileDto {
  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'Customer name is required',
  })
  name: string;

  @IsOptional()
  @Validate(GlobalValidation, ['IsEmail'], {
    message: 'Email format is incorrect',
  })
  email?: string;

  @Transform(({ value }) => Number(value))
  @Validate(GlobalValidation, ['IsNumber'], {
    message: 'Phone number should be in number',
  })
  phone: number;

  @IsOptional()
  @Validate(GlobalValidation, ['IsDateString'], {
    message: 'Date of birth should be in YYYY-mm-dd format',
  })
  date_of_birth: string;

  @IsOptional()
  @IsEnum(['male', 'female', 'others'], {
    message: 'Gender should be male, female, or others',
  })
  @Transform(({ value }) => (value === '' ? null : value)) // ✅ Fix: empty string → null
  gender?: 'male' | 'female' | 'others' | null;

  @IsOptional()
  profile_pic?: string;
}
