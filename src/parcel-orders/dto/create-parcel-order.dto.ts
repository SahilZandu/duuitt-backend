import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
  Validate,
  IsEnum,
} from 'class-validator';
import { GlobalValidation } from '../../common/validations/validations';
import { ObjectId } from 'mongodb';
export class CreateParcelOrderDto {

  @IsNotEmpty({})
  rider_id: number;

  @IsNotEmpty()
  parcel_id: number;

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Sender's primary arddress is required",
  })
  @Validate(GlobalValidation, ['IsString'], {
    message: "Sender's primary arddress should be in string",
  })

  sender_primary_address: string;

  // @Validate(GlobalValidation, ['IsEmpty'], {
  //   message: "Sender's secondary arddress is required",
  // })
  // @Validate(GlobalValidation, ['IsString'], {
  //   message: "Sender's secondary arddress should be in string",
  // })
  
  @IsOptional()
  sender_secondary_address?: string;

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Receiver's primary arddress is required",
  })
  @Validate(GlobalValidation, ['IsString'], {
    message: "Receiver's primary arddress should be in string",
  })
  receiver_primary_address: string;

  // @Validate(GlobalValidation, ['IsEmpty'], {
  //   message: "Receiver' secondary arddress is required",
  // })
  // @Validate(GlobalValidation, ['IsString'], {
  //   message: "Receiver's secondary arddress should be in string",
  // })
  @IsOptional()
  receiver_secondary_address?: string;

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

  // @Validate(GlobalValidation, ['IsEmpty'], {
  //   message: 'Created at date is required',
  // })
  // @Validate(GlobalValidation, ['IsDateString'], {
  //   message: 'Date format shoud be YYYY-MM-DD HH:MM:SS',
  // })
  // created_at: Date;
}
