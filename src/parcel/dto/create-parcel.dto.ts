import { IsNotEmpty, IsString, Validate } from 'class-validator';
import { GlobalValidation } from '../../common/validations/validations';
import { ManyToOne } from 'typeorm';

export class CreateParcelDto {
  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Parcel's weight is required",
  })
  @Validate(GlobalValidation, ['IsNumber'], {
    message: "Parcel's weignt should be in number",
  })
  weight: number;

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Parcel's category is required",
  })
  @Validate(GlobalValidation, ['IsString'], {
    message: "Parcel's category should be in string",
  })
  type: string;

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Parcel's quantity is required",
  })
  @Validate(GlobalValidation, ['IsNumber'], {
    message: "Parcel's quantity should be in string",
  })
  quantity: string;

  @IsNotEmpty({ message: "Customer's id is required" })
  @IsString({ message: 'Customer id should be string' })
  customer_id: string;
}
