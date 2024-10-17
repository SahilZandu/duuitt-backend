import { Validate, IsOptional } from 'class-validator';
import { GlobalValidation, } from '../../../common/validations/validations';
export class CancelOrderByRidersDto {
  @Validate(GlobalValidation, ['IsEmpty'], { message: 'Order id is required' })
  order_id: string;

  @IsOptional()
  rider_id?: string;

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'Reason of cancellation by is required',
  })
  @Validate(GlobalValidation, ['IsString'], {
    message: 'Reason of cancellation should be in string',
  })
  reason_of_cancellation: string;

}
