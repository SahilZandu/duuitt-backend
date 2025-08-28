import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsEmail,
  IsEnum,
  IsBoolean,
  IsNumber,
  Validate,
  IsInt,
} from 'class-validator';
import mongoose from 'mongoose';
import { GlobalValidation } from 'src/common/validations/validations';
import { Transform, Type } from 'class-transformer';
export class CreateRestaurantDto {
  @IsOptional()
  vendor_id?: any;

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
  @IsString()
  landmark: string;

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
  @IsEnum(['veg', 'non-veg', 'both'], {
    message: "Value must be 'veg' , 'non-veg' 'both'",
  })
  veg_non_veg: string;

  @IsNotEmpty()
  /// @Validate(GlobalValidation,['IsNumber'],{message:"Minimum order value should be number"})
  minimum_order_value: number;

  @IsOptional()
  assets: string[];

  @IsOptional()
  extras: string[];

  @IsOptional()
  remarks: string;

  @IsOptional()
  banner: string;

  @IsBoolean()
  @IsNotEmpty()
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

  @IsOptional()
  @IsNumber()
  total_org_amt?: number;

  @IsOptional()
  payment_logs?: any[];
}
