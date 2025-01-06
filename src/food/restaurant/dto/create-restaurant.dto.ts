import { IsNotEmpty, IsOptional,IsString, IsEmail, IsEnum, IsBoolean, IsNumber, Validate } from 'class-validator';
import mongoose from 'mongoose';
import {GlobalValidation} from "src/common/validations/validations"
export class CreateRestaurantDto {

 @IsOptional()
  vendor_id?:mongoose.Types.ObjectId

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsString()
  about: string;

  @IsNotEmpty()
  @IsString()
  address: string;

  @IsNotEmpty()
  //@Validate(GlobalValidation,['IsNumber'],{message:"Phone number should be number"})
  phone: number;

  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @IsString()
  date_of_founding: string;

  @IsNotEmpty()
  @IsEnum(['veg', 'non-veg'], { message: "Value must be 'veg' or 'non-veg'" })
  veg_non_veg: string;

  @IsNotEmpty()
 /// @Validate(GlobalValidation,['IsNumber'],{message:"Minimum order value should be number"})
  minimum_order_value: number;


  @IsOptional()
  assets: string[];

  @IsOptional()
  banner:string


  @IsBoolean()
  is_online: boolean;

  @IsNotEmpty()
  @Validate(GlobalValidation, ['IsTimeString'], { message: 'Time format should be mi:ss' })
  minimum_order_preparation_time: string;

  @IsOptional()
  timings?: {
    is_all_day: boolean,
    "all_days"?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]},
    "specified"?: {
        0?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Sunday
        1?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Monday
        2?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Tuesday
        3?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Wednesday
        4?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Thursday
        5?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Friday
        6?: {"outlet_status":boolean,"timings":{"days_of_week":number,"is_edit_delete":boolean, open_times: string; close_time: string }[]}; // Saturday
    }
};
@IsOptional()
deletedAt?: Date | null;


}
