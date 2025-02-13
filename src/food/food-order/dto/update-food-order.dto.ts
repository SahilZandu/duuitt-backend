import { PartialType } from '@nestjs/mapped-types';
import { CreateFoodOrderDto } from './create-food-order.dto';
import { IsNotEmpty } from 'class-validator';

export class UpdateFoodOrderDto extends PartialType(CreateFoodOrderDto) {

    @IsNotEmpty()
    food_order_id:any
}
