import { PartialType } from '@nestjs/mapped-types';
import { CreateDishItemDto } from './create-dish-item.dto';
import { IsNotEmpty,IsOptional } from "class-validator";
export class UpdateDishItemDto extends PartialType(CreateDishItemDto) {
    @IsNotEmpty({ message: 'Restaurant id is required' })
    restaurant_id:any

    @IsNotEmpty({message:"Dish category id is required"})
    dish_category_id:any

    // @IsNotEmpty({message:"Dish id id is required"})
    // dish_id:any

    @IsNotEmpty({message:"Dish item id is required"})
    dish_item_id:any


}
