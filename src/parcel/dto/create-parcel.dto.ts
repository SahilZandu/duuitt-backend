import { IsNotEmpty, IsString, Validate,IsEnum } from 'class-validator';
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
@IsEnum(["documents","glass","liquid","food","electric","others"],{"message":"Parcel can be  glass, liquid , food ,electric or others"})
type:string;

@Validate(GlobalValidation, ['IsEmpty'], {
    message: "Parcel's quantity is required",
  })
  @Validate(GlobalValidation, ['IsNumber'], {
    message: "Parcel's quantity should be in number",
  })
  quantity: number;

  
}
