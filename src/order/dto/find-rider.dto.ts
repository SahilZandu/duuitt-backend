import {IsNotEmpty,IsEnum, IsObject,ValidateNested} from "class-validator"
import { Type } from 'class-transformer';
class GeoLocation{
    @IsNotEmpty()
    lat:string
  
    @IsNotEmpty()
    lng:string
  }
export class FindRiderDto{

    @IsObject()
    // @ValidateNested()
    // @Type(() => GeoLocation) // Use class-transformer to convert plain object to GeoLocationDto
    geo_location: {lat:string,lng:string};
  
@IsNotEmpty()
@IsEnum(['cash','online'],{message:"Payment mode must be one of the following values: cash , online"})
payment_mode: string;

@IsNotEmpty()
total_amount: number;


@IsNotEmpty()
parcel_id:string


}