import { IsNotEmpty,IsOptional,ValidateNested, IsString, Validate,IsEnum,IsObject } from 'class-validator';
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
   primary_address:string

   @IsNotEmpty()
   custom_address:string;
   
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
@IsEnum(["documents","glass","liquid","food","electronic","others"],{"message":"Parcel can be  glass, liquid , food ,electric or others"})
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

  
}
