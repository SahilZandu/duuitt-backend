import { GlobalValidation } from '../../common/validations/validations';
import { Validate, IsEnum, IsOptional, IsNumberString } from 'class-validator';
import { Transform } from 'class-transformer';
export class RiderProfileDto {
  @Validate(GlobalValidation, ['IsEmpty'], { message: 'Name is required' })
  name: string;

  // @IsOptional()
  // last_name?:string
  //    @ValidateIf(o=> !o.hasOwnProperty('phone'))
  @IsOptional()
  @Validate(GlobalValidation, ['IsEmail'], {
    message: 'Email format is incorrect',
  })
  email: string;

  @Transform(({ value }) => Number(value))
  @Validate(GlobalValidation, ['IsNumber'], {
    message: 'Phone number should be in number',
  })
  phone: number;

  @Validate(GlobalValidation, ['IsDateString'], {
    message: 'Date of birth should be in YYYY-mm-dd hh:ii:ss format',
  })
  date_of_birth: string;

  // @IsOptional()
  // @IsEnum(['male', 'female', 'others'], {
  //   message: 'Gender should be in male, female or others',
  // })
  // gender: string;
  @IsOptional()
  @IsEnum(['male', 'female', 'others'], {
    message: 'Gender should be male, female, or others',
  })
  gender?: 'male' | 'female' | 'others' | null;

  @IsOptional()
  profile_pic?: string;
}
