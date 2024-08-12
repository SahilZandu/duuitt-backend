import { ManyToOne } from "typeorm";
import { IsString, IsNotEmpty, IsOptional ,IsDateString,Validate
} from "class-validator";
import {GlobalValidation} from "../../common/validations/validations"
import {Customer} from "../../customer/entities/customer.entity"
export class CreateParcelOrderDto {

  @IsOptional({})
  rider_id:number

  @IsOptional()
  parcel_id:number;

 @Validate(GlobalValidation,['IsEmpty'],{message:"Sender's primary arddress is required"}) 
 @Validate(GlobalValidation,['IsString'],{message:"Sender's primary arddress should be in string"}) 
 sender_primary_adress:string;
  
 @Validate(GlobalValidation,['IsEmpty'],{message:"Sender's secondary arddress is required"}) 
 @Validate(GlobalValidation,['IsString'],{message:"Sender's secondary arddress should be in string"}) 
 sendor_secondary_address:string;

  @Validate(GlobalValidation,['IsEmpty'],{message:"Receiver's primary arddress is required"}) 
  @Validate(GlobalValidation,['IsString'],{message:"Receiver's primary arddress should be in string"}) 
  receiver_primary_address:string;

  @Validate(GlobalValidation,['IsEmpty'],{message:"Receiver' secondary arddress is required"}) 
  @Validate(GlobalValidation,['IsString'],{message:"Receiver's secondary arddress should be in string"}) 
  receiver_secondary_address:string;
  
  @Validate(GlobalValidation,['IsEmpty'],{message:"Created at date is required"}) 
  @Validate(GlobalValidation,['IsDateString'],{message:"Date format shoud be YYYY-MM-DD HH:MM:SS"}) 
  created_at:Date;

  @IsOptional()
  order_cancel_by?:string

  @IsOptional()
  Order_cancel_by_id?:string

  @IsOptional()
  reason_of_cancellation?:string
 
   

  

}
