import {
  IsNotEmpty,
  IsObject,
  IsOptional,
  Validate,
  ValidateNested,
} from 'class-validator';
import { GlobalValidation } from 'src/common/validations/validations';
import { Type } from 'class-transformer';
class Vehicle {
  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'Expiry date is required',
  })
  expiry_date: string;

  @IsOptional()
  front: string;

  @IsOptional()
  status: string;
}
export class VehicleInsuranceDto {
  @IsObject()
  @ValidateNested()
  @Type(() => Vehicle)
  vehicle_insurance: Vehicle;
}
