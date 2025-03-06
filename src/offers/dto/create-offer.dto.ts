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

export class CreateOfferDto {
  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsNotEmpty()
  @IsEnum(['percentage', 'price'])
  discount_type: 'percentage' | 'price';

  @IsOptional()
  discount_price?: number;

  @IsOptional()
  discount_percentage?: number;

  @IsOptional()
  referral_code?: string;

  @IsBoolean()
  status: boolean;

  @IsOptional()
  restaurant_id: any;

  @IsOptional()
  recomended: boolean;

  @IsOptional()
  expiresAt: Date;
}
