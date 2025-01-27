import { PartialType } from '@nestjs/mapped-types';
import { CreateFoodItemDto } from './create-food-item.dto';
import {  IsEnum, IsNumber, Validate,IsBoolean, IsOptional,IsNotEmpty } from 'class-validator';
import { Transform } from 'class-transformer';
export enum VegNonVeg {
    Veg = 'veg',
    NonVeg = 'non-veg',
    Egg='egg'
  }
  
  // Enum for status
  export enum Status {
    Active = 'active',
    Inactive = 'inactive',
  }
export class UpdateFoodItemDto {

  @IsNotEmpty()  // Ensures restaurant_id is not empty
  food_item_id:any;

  @IsNotEmpty()  // Ensures name is not empty
  name: string;

   // Ensures it's a valid Mongo ObjectId
  @IsNotEmpty()  // Ensures restaurant_id is not empty
  restaurant_id:any;


  @IsOptional()  // Ensures category is not empty
  category: string;

  @IsOptional()
  image?:string

  @IsNotEmpty()  // Ensures dish is not empty
  dish_type_id: any;

  @IsOptional()  // Ensures cusine is not empty
  cusine: string;

  @IsEnum(VegNonVeg)
  @IsNotEmpty()  // Ensures vegNonveg is not empty
  veg_nonveg: VegNonVeg;

  @IsNotEmpty()  // Ensures tag is not empty
  tag: string;


  @IsBoolean()
  @Transform(({ value }) => value === 'true')
  @IsNotEmpty()  // Ensures status is not empty
  status: boolean;



  @IsNotEmpty() 
//  @Validate(GlobalValidation,['IsNumber'],{"message":"Default price should be number"})
  // Ensures default_price is not empty
  default_price: number;

  @IsNotEmpty()
  description:string

  @IsNotEmpty() 
  //@Validate(GlobalValidation,['IsNumber'],{"message":"Selling price should be number"})
  // Ensures price is not empty
  selling_price: number;

  @IsOptional()
  quantity:number

  @IsBoolean()
  @IsNotEmpty()
  @Transform(({ value }) => value === 'true')
  recomended:boolean
  
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true')
  in_stock:boolean=true
  
  
}

