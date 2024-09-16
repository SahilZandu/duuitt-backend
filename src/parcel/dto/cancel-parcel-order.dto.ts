import { Validate,IsEnum, IsNotEmpty } from 'class-validator';
import { GlobalValidation, } from '../../common/validations/validations';
export class CancelParcelOrderDto {
  @Validate(GlobalValidation, ['IsEmpty'], { message: 'Parcel id is required' })
  parcel_id: string;

  // @Validate(GlobalValidation, ['IsEmpty'], { message: 'Parcel order id is required' })
  // _id: string;

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'Order cancelled by is required',
  })
  @Validate(GlobalValidation, ['IsString'], {
    message: 'Order cancelled by should be in string',
  })
  @IsEnum(['customer'],{message:"order_cancel_by is required and can only be declined by  customer"})
  order_cancel_by: string;

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'Reason of cancellation by is required',
  })
  @Validate(GlobalValidation, ['IsString'], {
    message: 'Reason of cancellation should be in string',
  })
  reason_of_cancellation?: string;

  @IsNotEmpty()
  @IsEnum(['cancelled'],{message:"Status must be one of the following values: cancelled"})
  status: string;
}
