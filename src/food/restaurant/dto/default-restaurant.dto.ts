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
    is_all_day: boolean,
    "all_days"?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]},
    "specified"?: {

        1?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Monday
        2?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Tuesday
        3?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Wednesday
        4?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Thursday
        5?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Friday
        6?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Saturday
        7?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Sunday
    }
};
@IsOptional()
deletedAt?: Date | null;



}
