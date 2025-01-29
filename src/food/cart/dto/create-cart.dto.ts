import { IsArray, IsMongoId, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import mongoose from 'mongoose';

class CartItemmDto {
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
  sub_total: number;

  @IsNumber()
  quantity: number;

  IsOptional
  @IsNumber()
  add_on_amount: number;

  @IsNumber()
  grand_total: number;
}

export class CreateCartDto {
  @IsNotEmpty()
  restaurant_id: any;

  @IsNotEmpty()
  user_id: any;

  @IsArray()
  @Type(() => CartItemmDto)
  cart_items: CartItemmDto[];
}
