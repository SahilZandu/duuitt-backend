import { Validate,IsEnum, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';
import { GlobalValidation, } from '../../common/validations/validations';
export class CancelOrderDto {
  
  
  @Validate(GlobalValidation, ['IsEmpty'], { message: 'Order id is required' })
  order_id: string;

  @IsOptional()
  user_id:string 

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'Reason of cancellation by is required',
  })
  @Validate(GlobalValidation, ['IsString'], {
    message: 'Reason of cancellation should be in string',
  })
  reason_of_cancellation?: string;
  @IsNotEmpty()
  @IsEnum(["rider",'customer'],{message:"User should be rider or customer"})
  user_type:string
  
  @IsNotEmpty()
  @IsEnum(["food","ride","parcel"],{message:"Order can be food,rider,parcel"})
  order_type:string


}
