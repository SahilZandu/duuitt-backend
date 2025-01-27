import {
    IsNotEmpty,IsOptional
  } from 'class-validator';
  
export class CreateDishCategoryDto {

    
    // @IsOptional()
    // restaurant_id:any

    @IsNotEmpty({message:"Dish category name is required"})
    name:string

    @IsNotEmpty({message:"Dish category position is required"})
    position:number

    @IsOptional()
    dish_image:string

    @IsNotEmpty({message:"Description is required"})
    description:string


}
