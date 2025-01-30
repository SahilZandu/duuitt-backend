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
    image:string

    @IsOptional()
    cuisine:string

    @IsNotEmpty({message:"Description is required"})
    description:string


}
