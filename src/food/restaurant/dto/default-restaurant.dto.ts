import {
  IsOptional,
  IsEmail,
  IsBoolean,
  IsNumber,
  IsInt,
} from 'class-validator';
import mongoose from 'mongoose';
import { Transform, Type } from 'class-transformer';
import { GlobalValidation } from 'src/common/validations/validations';
export class DefaultRestaurantDto {
  @IsOptional()
  vendor_id?: mongoose.Types.ObjectId;

  @IsOptional()
  name: string = 'Restaurant Name' + Date.now();

  @IsOptional()
  about: string = 'About Restaurant';

  @IsOptional()
  address: string = 'Restaurant Address';

  @IsOptional()
  landmark: string;

  @IsOptional()
  phone: number = Date.now();

  @IsOptional()
  @IsEmail()
  email: string = 'restaurant' + Date.now() + '@gmail.com';

  @IsOptional()
  date_of_founding: string = 'xxxx-xx-xx';

  @IsOptional()
  veg_non_veg: string = 'veg';

  @IsOptional()
  minimum_order_value: number = 1;

  @IsOptional()
  banner: string = '';

  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  is_online: boolean = true;

  @IsOptional()
  reason_to_offline: string;

  @IsOptional()
  assets: [string];

  @IsOptional()
  extras: [string];

  @IsOptional()
  remarks: string;

  @IsOptional()
  timings?: {
    is_all_day: boolean;
    all_days?: {
      outlet_status: boolean;
      timings: {
        days_of_week: number;
        is_edit_delete: boolean;
        open_times: string;
        close_time: string;
      }[];
    };
    specified?: [
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Monday
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Tuesday
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Wednesday
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Thursday
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Friday
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Saturday
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Sunday
    ];
  };
  @IsOptional()
  deletedAt?: Date | null;

  @IsOptional()
  lat: string;

  @IsOptional()
  lng: string;

  @IsOptional()
  location: { type: string; coordinates: [] };

  @IsOptional()
  @IsNumber({}, { message: 'gst_percentage must be a number' })
  @Type(() => Number)
  gst_percentage: number;

  @IsOptional()
  @IsNumber({}, { message: 'restaurant_charge must be a number' })
  @Type(() => Number)
  restaurant_charge: number;

  @IsOptional()
  @IsNumber({}, { message: 'minimum_order_preparation_time must be a number' })
  @Type(() => Number)
  minimum_order_preparation_time?: number;

  @IsOptional()
  @IsNumber()
  taste_rating_avg?: number;

  @IsOptional()
  @IsNumber()
  packaging_rating_avg?: number;

  @IsOptional()
  @IsNumber()
  value_rating_avg?: number;

  @IsOptional()
  @IsNumber()
  food_rating_avg?: number;

  @IsOptional()
  @IsInt()
  total_food_reviews?: number;
}
