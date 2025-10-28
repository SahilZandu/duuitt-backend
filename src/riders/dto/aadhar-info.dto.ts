import {
  IsNotEmpty,
  IsObject,
  IsOptional,
  Validate,
  ValidateNested,
} from 'class-validator';
import { GlobalValidation } from 'src/common/validations/validations';
import { Type } from 'class-transformer';

class Aadhar {
  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'Aadhar number is required',
  })
  aadhar_number: string;

  @IsOptional()
  front: string;

  @IsOptional()
  back: string;

  @IsOptional()
  status: string;
}
export class AadharDto {
  @IsObject()
  @ValidateNested()
  @Type(() => Aadhar)
  aadhar: Aadhar;
}
