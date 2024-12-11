import { IsNotEmpty, IsOptional,IsString, IsEmail, IsEnum, IsBoolean, IsNumber, Validate } from 'class-validator';
import mongoose from 'mongoose';
import {GlobalValidation} from "src/common/validations/validations"
export class CreateRestaurantDto {

 @IsOptional()
  vendor_id?:mongoose.Types.ObjectId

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
  @IsNumber()
  phone: number;

  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @IsString()
  date_of_founding: string;

  @IsNotEmpty()
  @IsEnum(['veg', 'non-veg'], { message: "Value must be 'veg' or 'non-veg'" })
  veg_non_veg: string;

  @IsNotEmpty()
  @IsNumber()
  minimum_order_value: number;

  @IsBoolean()
  is_online: boolean;

  @IsNotEmpty()
  @Validate(GlobalValidation, ['IsTimeString'], { message: 'Time format should be mi:ss' })
  minimum_order_preparation_time: string;

}
