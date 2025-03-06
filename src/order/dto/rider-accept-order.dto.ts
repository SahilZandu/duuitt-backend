import {IsNotEmpty,IsOptional,IsEnum,IsObject,ValidateNested} from "class-validator"

class ParcelOtps{
    @IsNotEmpty()
    sender_otp:number
  
    @IsNotEmpty()
    receiver_otp:number
  }
export class RiderAcceptOrderDto{
@IsNotEmpty()
@IsEnum(['pending' , 'find-rider' ,'accepted','arrive_to_pick','picked','arrived_to_destination', 'rejected', 'completed',"cancelled",'deleted'],{message:"Status must be one of the following values: pending,find-rider,accepted,arrive to pick,picked,arrived to destination,rejected,completed,cancelled,deleted"})
status: string;

@IsOptional()
rider_id:any

@IsNotEmpty()
parcel_id:string

@IsOptional()
@IsObject()
@ValidateNested()
parcel_otp?:ParcelOtps

}