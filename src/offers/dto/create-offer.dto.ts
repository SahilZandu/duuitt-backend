import {
  IsBoolean,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsString,
  IsNumber,
  IsMongoId,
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
export class CreateOfferDto {
  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsNotEmpty()
  @IsEnum(['percentage', 'price'])
  discount_type: 'percentage' | 'price';

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  discount_price?: number;

  @IsOptional()
  @IsMongoId()
  vendor_id?: string | null|'';

  @IsOptional()
  discount_percentage?: number;

  @IsOptional()

  @IsBoolean()
  status: boolean;

  @IsOptional()
  restaurant_id: any;

  @IsOptional()
  recomended: boolean;

  // @IsOptional()
  // expiresAt: Date;

  @IsOptional()
  @IsString()
  referral_code?: string;


  @IsOptional()
  @IsBoolean()
  is_vendor_specific?: boolean;


  @IsOptional()
  @Type(() => UsageConditionsDto)
  usage_conditions?: UsageConditionsDto;
}
