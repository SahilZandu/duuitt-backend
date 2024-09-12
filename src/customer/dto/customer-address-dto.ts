import { IsLatLong,IsNotEmpty,IsOptional,Validate ,IsEnum,IsObject,ValidateNested,IsNotEmptyObject} from "class-validator";
import { GlobalValidation } from "src/common/validations/validations";
import { Type } from 'class-transformer';
class GeoLocation{
    @IsNotEmpty()
    lat:string

    @IsNotEmpty()
    lng:string
}
export class CustomerAddressDto{


    @IsNotEmpty()
    title:string

    @IsNotEmpty()
    name:string

    @IsNotEmpty()
    @Validate(GlobalValidation,['IsNumber'],{"message":"Phone number should be number"})
    phone:number

    @IsNotEmpty()
    address:string

    @IsOptional()
    landmark?:string

    @IsNotEmpty()
    @IsEnum(['add','update','delete'],{message:"type can be add,edit,delete"})
    type:string;

    @IsNotEmpty()
    address_detail:string
    
   @IsObject({ message: 'Location must be an object' })
   @ValidateNested({ each: true })
   @Type(()=>GeoLocation)
   geo_location:GeoLocation

   @IsNotEmpty()
   location_id:string



}
