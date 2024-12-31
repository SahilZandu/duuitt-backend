import { PartialType } from '@nestjs/mapped-types';
import { CreateRestaurantDto } from './create-restaurant.dto';
import { IsNotEmpty } from 'class-validator';

export class UpdateRestaurantDto extends PartialType(CreateRestaurantDto) {

    @IsNotEmpty()
    restaurant_id:any

}
