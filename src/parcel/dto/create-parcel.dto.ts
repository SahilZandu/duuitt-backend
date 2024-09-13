import { IsNotEmpty, IsString, Validate,IsEnum,IsObject } from 'class-validator';
import { GlobalValidation } from '../../common/validations/validations';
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
  @IsObject({ message: "Sender's address must be an object" })
  sender_address:{"primary_address":string,"custom_address":string,landmark:string,name:string,phone:number,
    geo_location:{lat:string,lng:string}
  };

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: "Receiver's address is required",
  })
  @IsObject({ message: "Receiver's address must be an object" })
  receiver_address:{"primary_address":string,"custom_address":string,landmark:string,name:string,phone:number,
  geo_location:{lat:string,lng:string}
  };

  
}
