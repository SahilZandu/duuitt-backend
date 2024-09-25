
import { IsObject ,IsNotEmpty} from "class-validator";
class GeoLocation{
    @IsNotEmpty()
    lat:string
  
    @IsNotEmpty()
    lng:string
  }
export class CurrentLocation{
   
}