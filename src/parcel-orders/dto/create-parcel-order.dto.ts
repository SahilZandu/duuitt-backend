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

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Sender's address is required",
  })
  @IsObject({ message: "Sender's address must be an object" })
  sender_address:{"primary_address":string,"custom_address":string,landmark:string,name:string,phone:number};

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Receiver's address is required",
  })
  @IsObject({ message: "Receiver's address must be an object" })
  receiver_address:{"primary_address":string,"custom_address":string,landmark:string,name:string,phone:number};

  @IsOptional()
  @IsEnum(['customer', 'rider'])
  order_cancel_by?: string;

  @IsOptional()
  reason_of_cancellation?: string;

  @IsOptional()
  @IsEnum(['avoid_calling', 'dont_ring_bell', 'leave_at_door', 'leave_at_guard'])
  delivery_instruction?: string;

  @IsOptional()
  @IsEnum(['pending', 'accepted', 'rejected', 'delivered'],{message:"Status must be one of the following values: pending, accepted, rejected, delivered'"})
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
