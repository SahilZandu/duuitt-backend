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
  IsDate,
  Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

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
  @IsBoolean()
  delivery_only?: boolean;

  @IsOptional()
  @IsBoolean()
  pickup_only?: boolean;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  valid_from?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  valid_until?: Date;

  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  specific_user_ids?: string[];
}

export class VendorStatusDto {
  @IsNotEmpty()
  @IsMongoId()
  vendor_id: string;

  @IsEnum(['pending', 'active', 'deactivate'])
  status: 'pending' | 'active' | 'deactivate';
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
  @Type(() => Number)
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

  // @IsOptional()
  // @IsArray()
  // @IsMongoId({ each: true }) // ✅ validate each element as an ObjectId
  // vendor_id?: string[];
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VendorStatusDto)
  vendor_list?: VendorStatusDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => UsageConditionsDto)
  usage_conditions?: UsageConditionsDto;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  max_usage_limit?: number;

  @IsOptional()
  @IsEnum(['admin', 'restaurant'])
  type?: 'admin' | 'restaurant';

  @IsOptional()
  @IsBoolean()
  is_vendor_accepted?: boolean;
}
