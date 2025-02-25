import {
  IsArray,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import mongoose from 'mongoose';

export class CartItemDto {
  @IsNotEmpty()
  @IsMongoId()
  food_item_id: mongoose.Schema.Types.ObjectId;

  @IsNotEmpty()
  @IsNumber()
  @Transform(({ value }) => Number(value))
  food_item_price: number;

  @IsOptional()
  @IsMongoId()
  varient_id?: mongoose.Schema.Types.ObjectId;

  @IsOptional()
  @IsString()
  varient_name?: string;

  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => Number(value))
  varient_price?: number;

  @IsOptional()
  @IsString()
  add_on?: string;

  @IsNotEmpty()
  @IsNumber()
  @Transform(({ value }) => Number(value))
  quantity: number;

  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => Number(value))
  add_on_amount?: number;
}

export class AddOnItemDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsNumber()
  @Transform(({ value }) => Number(value))
  price: number;

  @IsNotEmpty()
  @IsMongoId()
  _id: mongoose.Schema.Types.ObjectId;
}

export class SelectedAddOnDto {
  @IsNotEmpty()
  @IsMongoId()
  food_item_id: mongoose.Schema.Types.ObjectId;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddOnItemDto)
  add_on_items: AddOnItemDto[];
}

export class CreateCartDto {
  @IsNotEmpty()
  @IsMongoId()
  restaurant_id: mongoose.Schema.Types.ObjectId;

  @IsOptional()
  @IsMongoId()
  user_id?: mongoose.Schema.Types.ObjectId;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CartItemDto)
  @Transform(({ value }) => value ?? [])
  cart_items: CartItemDto[];

  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => Number(value))
  sub_total?: number;

  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => Number(value))
  grand_total?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SelectedAddOnDto)
  @Transform(({ value }) => value ?? [])
  selected_add_on?: SelectedAddOnDto[];
}
