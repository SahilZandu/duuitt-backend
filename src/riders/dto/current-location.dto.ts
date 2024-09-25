
import { IsObject ,IsNotEmpty,ValidateNested} from "class-validator";
import {Type} from "class-transformer"
class GeoLocation{
    @IsNotEmpty()
    lat:string
  
    @IsNotEmpty()
    lng:string
  }
export class CurrentLocation{

  @IsObject()
  @ValidateNested()
  @Type(() => GeoLocation) // Use class-transformer to convert plain object to GeoLocationDto
  current_location: GeoLocation;

   
}