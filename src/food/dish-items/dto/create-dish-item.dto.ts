import { IsNotEmpty,IsOptional,IsEnum } from "class-validator";
import mongoose from "mongoose";
export class CreateDishItemDto {

 
     @IsNotEmpty()
     restaurant_id?: mongoose.Types.ObjectId;
 
     @IsNotEmpty()
     dish_category_id?: mongoose.Types.ObjectId;
 
     @IsNotEmpty()
     name: string;
 
     @IsNotEmpty()
     description: string;
 
     @IsNotEmpty()
     base_price: string;
 
     @IsNotEmpty()
     selling_price: string;
 
     @IsNotEmpty()
     @IsEnum(['full_time', 'partial_time'])
     product_timing: string;
 
     @IsNotEmpty()
     @IsEnum(['simple', 'variable'])
     product_type: string;
 
     @IsNotEmpty()
     @IsEnum(['active', 'inactive'])
     status: string;

}
