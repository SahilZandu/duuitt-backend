import {IsNotEmpty,IsOptional,IsEnum,IsObject,ValidateNested} from "class-validator"

class ParcelOtps{
    @IsNotEmpty()
    sender_otp:number
  
    @IsNotEmpty()
    receiver_otp:number
  }
export class RiderAcceptOrderDto{
@IsNotEmpty()
@IsEnum(['pending', 'accepted','picked', 'rejected', 'delivered'],{message:"Status must be one of the following values: pending, accepted, picked, rejected, delivered'"})
status: string;

@IsNotEmpty()
parcel_id:string

@IsOptional()
@IsObject()
@ValidateNested()
parcel_otp?:ParcelOtps

}