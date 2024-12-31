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
  assets: [string];

  @IsOptional()
  minimum_order_preparation_time: string="10";

  @IsOptional()
    timings?: {
        is_all_day: boolean;
        all_days?: { from: string; to: string }[];
        specified?: {
            monday?: { from: string; to: string }[];
            tuesday?: { from: string; to: string }[];
            wednesday?: { from: string; to: string }[];
            thursday?: { from: string; to: string }[];
            friday?: { from: string; to: string }[];
            saturday?: { from: string; to: string }[];
            sunday?: { from: string; to: string }[];
        };
    };

}
