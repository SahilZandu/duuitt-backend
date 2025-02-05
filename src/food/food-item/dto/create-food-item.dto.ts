import {  IsEnum, IsNumber, Validate,IsBoolean, IsOptional,IsNotEmpty } from 'class-validator';
import { Transform } from 'class-transformer';
import {GlobalValidation} from "src/common/validations/validations"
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
export class CreateFoodItemDto {


  @IsEnum(VegNonVeg)
  @IsNotEmpty()  // Ensures vegNonveg is not empty
  veg_nonveg: VegNonVeg;

  @IsNotEmpty()
  dish_item_id:any 
}
