import { IsNotEmpty } from "class-validator";
export class CreateMenuItemDto {

     @IsNotEmpty({ message: 'Restaurant id is required' })
     restaurant_id:any

     @IsNotEmpty({message:"Menu group id is required"})
     menu_group_id:any

     @IsNotEmpty({message:"Food item id is required"})
     food_item_id:any

     @IsNotEmpty({message:"Position is required"})
     position:number


}
