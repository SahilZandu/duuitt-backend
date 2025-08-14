import {
  IsBoolean,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsString,
  IsNumber,
  IsMongoId,
  Min,
  ValidateNested,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UsageConditionsDto {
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
  valid_from?: Date;

  @IsOptional()
  @Type(() => Date)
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
  discount_percentage?: number;

  @IsOptional()
  @IsBoolean()
  status: boolean;

  @IsOptional()
  restaurant_id: any;

  @IsOptional()
  @IsBoolean()
  recomended: boolean;

  @IsOptional()
  @IsEnum(['admin', 'restaurant'])
  type?: 'admin' | 'restaurant';

  @IsOptional()
  @IsString()
  referral_code?: string;

  @IsOptional()
  @IsBoolean()
  is_vendor_specific?: boolean;

  @IsOptional()
  @Type(() => UsageConditionsDto)
  @ValidateNested()
  usage_conditions?: UsageConditionsDto;

  // ✅ Add this line to fix your issue:
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  max_usage_limit?: number;

  @IsOptional()
  @IsBoolean()
  is_vendor_accepted?: boolean;
}
