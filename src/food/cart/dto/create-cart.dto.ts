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
import mongoose from 'mongoose';
import { GlobalValidation } from '../../../common/validations/validations';

export class CartItemDto {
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
  @IsNumber()
  @Transform(({ value }) => Number(value))
  add_on_amount: number;

  @IsOptional()
  @IsArray()
  @Transform(({ value }) => value ?? [])
  selected_add_on?: string[];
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
  @Transform(({ value }) => value ?? [])
  cart_items: CartItemDto[];

  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => Number(value))
  sub_total: number;

  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => Number(value))
  grand_total: number;
}
