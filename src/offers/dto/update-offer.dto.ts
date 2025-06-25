import {
  IsString,
  IsNumber,
  IsEnum,
  IsOptional,
  IsNotEmpty,
  IsBoolean,
  IsMongoId,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class UsageConditionsDto {
  @IsOptional()
  @IsBoolean()
  new_users_only?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  min_order_value?: number;
  @IsOptional()
  @IsBoolean()
  first_order_of_day?: boolean;

  @IsOptional()
  @IsString()
  specific_category?: string;

  @IsOptional()
  @IsBoolean()
  one_time_per_user?: boolean;

  @IsOptional()
  @IsString()
  time_window_start?: string;

  @IsOptional()
  @IsString()
  time_window_end?: string;

  @IsOptional()
  @IsBoolean()
  delivery_only?: boolean;

  @IsOptional()
  @IsBoolean()
  pickup_only?: boolean;
}

export class UpdateOfferDto {
  @IsNotEmpty()
  offer_id: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(['percentage', 'price'])
  discount_type?: 'percentage' | 'price';

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  discount_price?: number;

  @IsOptional()
  @IsNumber()
  discount_percentage?: number;

  @IsOptional()
  @IsString()
  referral_code?: string;

  @IsOptional()
  @IsBoolean()
  status?: boolean;


  @IsOptional()
  restaurant_id: any;

  @IsOptional()
  @IsBoolean()
  recomended?: boolean;

  @IsOptional()
  @IsBoolean()
  is_vendor_specific?: boolean;

  @IsOptional()
  @IsMongoId({ message: 'vendor_id must be a valid MongoDB ObjectId' })
  vendor_id?: string;

  @IsOptional()
  expiresAt?: Date;

  @IsOptional()
  @ValidateNested()
  @Type(() => UsageConditionsDto)
  usage_conditions?: UsageConditionsDto;
}
