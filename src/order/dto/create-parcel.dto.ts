import {IsNotEmpty,IsOptional,ValidateNested, IsString, Validate,IsEnum,IsObject, IsArray } from 'class-validator';
import { GlobalValidation } from '../../common/validations/validations';
import { Type } from 'class-transformer';
class GeoLocation{
  @IsNotEmpty()
  lat:string

  @IsNotEmpty()
  lng:string
}

class AddressDto{

   @IsNotEmpty()
   address:string

   @IsNotEmpty()
   address_detail:string;
   
   @IsOptional()
    landmark?:string

   @IsNotEmpty()
   name?:string;

   @IsNotEmpty()
   phone:number

  @IsObject()
  @ValidateNested()
  @Type(() => GeoLocation) // Use class-transformer to convert plain object to GeoLocationDto
  geo_location: GeoLocation;



  }
class BillDetail{
  @IsNotEmpty()
  delivery_fee:number

  @IsNotEmpty()
  discount:number

  @IsNotEmpty()
  platform_fee:number

  @IsNotEmpty()
  gst:number

}
class ParcelOtps{
  @IsNotEmpty()
  sender_otp:number

  @IsNotEmpty()
  receiver_otp:number
}
export class CreateParcelDto {
  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Parcel's weight is required",
  })
  @Validate(GlobalValidation, ['IsNumber'], {
    message: "Parcel's weignt should be in number",
  })
  weight: number;

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Parcel's category is required",
  })
 
@IsNotEmpty()
@IsEnum(["Documents","Glass","Liquid","Food","Electronic","Others"],{"message":"Parcel can be Documents,Glass,Liquid,Food,Electronic,Others"})
type:string;

@Validate(GlobalValidation, ['IsEmpty'], {
    message: "Parcel's quantity is required",
  })
  @Validate(GlobalValidation, ['IsNumber'], {
    message: "Parcel's quantity should be in number",
  })
  quantity: number;
  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Sender's address is required",
  })
  @ValidateNested()
  @IsObject({ message: "Sender's address must be an object" })
  @Type(()=>AddressDto)
  sender_address:AddressDto

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Receiver's address is required",
  })
  @IsObject({ message: "Receiver's address must be an object" })
  @ValidateNested()
  @Type(()=>AddressDto)
  receiver_address:AddressDto

 @IsObject({message:"Bill detail should be object"})
 @ValidateNested()
 @Type(()=>BillDetail)
 billing_detail:BillDetail

@IsOptional()
rider_id:string=null 

@IsNotEmpty()
@IsEnum(['pending', 'accepted','picked', 'rejected', 'delivered'],{message:"Status must be one of the following values: pending, accepted, picked, rejected, delivered'"})
status: string='pending';

@IsOptional()
amount:number

@IsOptional()
distance?:number

@IsOptional()
@IsEnum(['cash','online'],{message:"Payment mode must be one of the following values: cash , online"})
payment_mode: string;

@IsOptional()
@IsEnum([1,2,3,4,5])
rating_to_rider?:number

@IsOptional()
rating_review?:string

@IsOptional()
tracking_id?:string

@Validate(GlobalValidation,['IsEmpty'],{message:"Order type is required"})
@IsEnum(['parcel','ride','food'],{message:"Order can be of type parcel , ride , food"})
order_type:string

@IsOptional()
@IsArray()
@IsString({ each: true }) // Ensures each element in the array is a string
rejected_by_riders?: string[];

@IsOptional()
@IsObject()
@ValidateNested()
parcel_otp:ParcelOtps

}
