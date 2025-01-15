import { PartialType } from '@nestjs/mapped-types';
import { CreateRestaurantDto } from './create-restaurant.dto';
import { IsNotEmpty, IsOptional } from 'class-validator';

export class UpdateRestaurantDto extends PartialType(CreateRestaurantDto) {

    @IsNotEmpty()
    restaurant_id:any

    @IsOptional()
    assets?: any[];

    @IsOptional()
    extras: any[];

    @IsOptional()
    banner: string;
  
    @IsOptional()
    reason_to_offline:string

    @IsOptional()
    remarks:string

    @IsOptional()
    lat:string
   
    @IsOptional()
    lng:string

    @IsOptional()
    location:{type:string,coordinates: [Number]}
}
