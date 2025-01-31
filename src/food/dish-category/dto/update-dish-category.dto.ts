import { PartialType } from '@nestjs/mapped-types';

import { CreateDishCategoryDto } from './create-dish-category.dto';
import {IsNotEmpty,IsOptional, IsString} from 'class-validator';
export class UpdateDishCategoryDto extends PartialType(CreateDishCategoryDto){
    //@IsOptional({ message: 'Restaurant id is required' })
   //@IsNotEmpty({ message: 'Restaurant id is required' })

//    @IsNotEmpty()
//    restaurant_id:any

   @IsNotEmpty({message:"Dish category id is required"})
   dish_category_id:any


   @IsOptional({message:"Menu name is required"})
   name:string

   @IsOptional({message:"Menu position is required"})
   position:number

   @IsOptional()
   image:string
   
   @IsOptional()
   cuisine:string

   @IsOptional({message:"Status is required"})
   status:boolean

   @IsOptional()
   old_image:string

}
