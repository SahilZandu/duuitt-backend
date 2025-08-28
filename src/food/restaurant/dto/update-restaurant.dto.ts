import { PartialType } from '@nestjs/mapped-types';
import { CreateRestaurantDto } from './create-restaurant.dto';
import {
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsString,
  IsEmail,
  IsEnum,
  IsNumber,
  IsArray,
  IsInt,
} from 'class-validator';

import { Transform, Type } from 'class-transformer';
export class UpdateRestaurantDto extends PartialType(CreateRestaurantDto) {
  @IsOptional()
  vendor_id: any;

  @IsOptional()
  restaurant_id?: any;

  @IsOptional()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  about: string;

  @IsOptional()
  @IsString()
  address: string;

  @IsOptional()
  @IsString()
  landmark: string;

  @IsOptional()
  //@Validate(GlobalValidation,['IsNumber'],{message:"Phone number should be number"})
  phone: number;

  @IsOptional()
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  date_of_founding: string;

  @IsOptional()
  @IsEnum(['veg', 'non-veg', 'both'], {
    message: "Value must be 'veg','non-veg' or 'both'",
  })
  veg_non_veg: string;

  @IsOptional()
  /// @Validate(GlobalValidation,['IsNumber'],{message:"Minimum order value should be number"})
  minimum_order_value: number;

  @IsOptional()
  assets: string[];

  @IsOptional()
  files?: any;

  @IsOptional()
  extras: string[];

  @IsOptional()
  remarks: string;

  @IsOptional()
  banner: string;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true')
  is_online: boolean;

  @IsOptional()
  reason_to_offline: string;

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

  // ✅ Added fields required by updateRestaurantTimings method
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  is_all_day: boolean;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  day_of_week?: number; // single number, e.g. 0 for Sunday, 1 for Monday, etc.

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

  @IsOptional()
  @IsNumber({}, { message: 'Admin commission must be a number' })
  @Type(() => Number)
  admin_commission: number;
}
