import { Validate,IsEnum } from 'class-validator';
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
  @IsEnum(['customer'],{message:"Order can be declined by customer"})
  order_cancel_by: string;

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'Reason of cancellation by is required',
  })
  @Validate(GlobalValidation, ['IsString'], {
    message: 'Reason of cancellation should be in string',
  })
  reason_of_cancellation?: string;
}
