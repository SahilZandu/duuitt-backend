import {
  IsNotEmpty,
  IsObject,
  IsOptional,
  Validate,
  ValidateNested,
} from 'class-validator';
import { GlobalValidation } from 'src/common/validations/validations';
import { Type } from 'class-transformer';
class License {
  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'License number is required',
  })
  license_number: string;

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'Expiry date is required',
  })
  @Validate(GlobalValidation, ['isDate'], {
    message: 'Expiry date should be in yyyy-mm-dd format',
  })
  expiry_date: string;

  @IsOptional()
  front: string;

  @IsOptional()
  back: string;

  @IsOptional()
  status: string;
}
export class VehicleLicenseDto {
  @IsObject()
  @ValidateNested()
  @Type(() => License)
  vehicle_license: License;
}
