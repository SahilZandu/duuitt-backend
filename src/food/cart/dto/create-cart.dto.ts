import {
  IsArray,
  IsMongoId,
  Validate,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import mongoose, { Types } from 'mongoose';
import { GlobalValidation } from '../../../common/validations/validations';

class CartItemDto {
  @IsOptional()
  _id?: Types.ObjectId; // <-- allows preassigned or generated IDs

  @IsNotEmpty()
  food_item_id: any;

  @IsNumber()
  food_item_price: number;

  @IsOptional()
  varient_id: any;

  @IsOptional()
  varient_name: string;

  @IsOptional()
  varient_price: number;

  @IsOptional()
  add_on?: string;

  @IsNumber()
  @Transform(({ value }) => Number(value))
  quantity: number;

  @IsOptional()
  @Validate(GlobalValidation, ['IsNumber'], {
    message: 'Add on amount number should be number',
  })
  @Transform(({ value }) => Number(value))
  add_on_amount: number;
}

export class CreateCartDto {
  @IsNotEmpty()
  restaurant_id: any;

  @IsOptional()
  user_id: any;

  @IsOptional()
  cart_id: any;

  @IsArray()
  @Type(() => CartItemDto)
  cart_items: CartItemDto[];

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @Validate(GlobalValidation, ['IsNumber'], {
    message: 'Sub total  should be number',
  })
  sub_total: number;

  @IsOptional()
  @IsNumber()
  discount_amount: number;

  @IsOptional()
  @IsNumber()
  distance_km: number;

  @IsOptional()
  @IsNumber()
  delivery_fee: number;

  @IsOptional()
  gst_percentage: number;

  @IsOptional()
  tax_amount: number;

  @IsOptional()
  restaurantChargePercentage: number;

  @IsOptional()
  restaurant_charge_amount: number;

  @IsOptional()
  platform_fee: number;

  @IsOptional()
  small_order_fee: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @Validate(GlobalValidation, ['IsNumber'], {
    message: 'Grand total  should be number',
  })
  grand_total: number;

  @IsOptional()
  offer_id: any;

  @IsOptional()
  gst_charges: number;

  @IsOptional()
  total_pay: number;
  @IsOptional()
  delivery_fee_gst: number;
}
