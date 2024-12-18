import { IsOptional, IsEmail} from 'class-validator';
import mongoose from 'mongoose';
import {GlobalValidation} from "src/common/validations/validations"
export class DefaultRestaurantDto {

 @IsOptional()
  vendor_id?:mongoose.Types.ObjectId

  @IsOptional()
  name: string="Restaurant Name";

  @IsOptional()
  about: string="About Restaurant";

  @IsOptional()
  address: string="Restaurant Address";

  @IsOptional()
  phone: number=0;

  @IsOptional()
  @IsEmail()
  email: string="restaurant@gmail.com";

  @IsOptional()
  date_of_founding: string="xxxx-xx-xx";

  @IsOptional()
  veg_non_veg: string="veg";

  @IsOptional()
  minimum_order_value: number=1;

  @IsOptional()
  is_online: boolean=true;


  @IsOptional()
  minimum_order_preparation_time: string="10";

}
