import { IsNotEmpty } from "class-validator";
export class CreateCategoryFoodDto {

    @IsNotEmpty({ message: 'Restaurant id is required' })
    restaurant_id:any

    @IsNotEmpty({ message: 'Category id is required' })
    category_id:any

    @IsNotEmpty({ message: 'Food item id is required' })
    dish_item_id:any[]
}
