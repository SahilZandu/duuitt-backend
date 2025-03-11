import { GlobalValidation } from '../../common/validations/validations';
import { Validate, IsEnum, IsOptional, IsNotEmpty } from 'class-validator';
export class BasicInfoDto {
  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'First name is required',
  })
  name: string;

  // @Validate(GlobalValidation,['IsEmpty'],{message:"Last name is required"})
  // last_name:string

  @IsNotEmpty()
  @Validate(GlobalValidation, ['IsEmail'], {
    message: 'Email format is incorrect',
  })
  email: string;

  @IsNotEmpty()
  @Validate(GlobalValidation, ['IsDateString'], {
    message: 'Date of birth should be in yyyy-mm-dd format',
  })
  date_of_birth: string;

  @IsNotEmpty()
  @Validate(GlobalValidation, ['IsNumber'], {
    message: 'Phone number should be in number',
  })
  phone: number;
}
