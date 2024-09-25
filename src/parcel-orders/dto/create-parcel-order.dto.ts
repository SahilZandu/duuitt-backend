import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
  Validate,
  IsEnum,
  IsObject
} from 'class-validator';
import { GlobalValidation } from '../../common/validations/validations';
import { ObjectId } from 'mongodb';
export class CreateParcelOrderDto {

  @IsNotEmpty({})
  rider_id: number;

  @IsNotEmpty()
  parcel_id: number;


  @IsOptional()
  @IsEnum(['customer', 'rider'])
  order_cancel_by?: string;

  @IsOptional()
  reason_of_cancellation?: string;

  @IsOptional()
  @IsEnum(['avoid_calling', 'dont_ring_bell', 'leave_at_door', 'leave_at_guard'])
  delivery_instruction?: string;

  @IsOptional()
  @IsEnum(['pending', 'accepted','picked', 'rejected', 'delivered'],{message:"Status must be one of the following values: pending, picked, accepted, rejected, delivered'"})
  status?: string;

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Payment mode is required",
  })
  @IsEnum(['cash','online'],{message:"Payment mode must be one of the following values: cash , online"})
  payment_mode: string;

  @IsEnum([1,2,3,4,5])
  @IsOptional()
  rating_to_rider?:number

  @IsOptional()
  rating_review?:string

  @IsOptional()
  tracking_id?:string

}
