import { IsNotEmpty,IsOptional,IsEnum } from "class-validator";
import mongoose from "mongoose";
export class CreateDishItemDto {

     
     @IsOptional()
     vendor_id?:string

     @IsNotEmpty()
     restaurant_id?: any;
 
     @IsNotEmpty()
     dish_category_id?: any;
 
     @IsNotEmpty()
     name: string;
 
     @IsOptional()
     title: string;

     @IsOptional()
     image?:string

     @IsOptional()
     veg_nonveg: string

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
//     @IsEnum(['active', 'inactive'])
     status: boolean;

     @IsOptional()
     tag:string

     @IsOptional()
     recomended:string

}
