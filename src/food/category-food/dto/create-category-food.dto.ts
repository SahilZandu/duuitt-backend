import { IsNotEmpty } from "class-validator";
export class CreateCategoryFoodDto {

    @IsNotEmpty()
    category_id:any

    @IsNotEmpty()
    food_item_id:[any]
}
