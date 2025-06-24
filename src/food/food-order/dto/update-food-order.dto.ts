import { PartialType } from '@nestjs/mapped-types';
import { CreateFoodOrderDto } from './create-food-order.dto';
import { IsNotEmpty, IsObject, IsOptional } from 'class-validator';

export class UpdateFoodOrderDto extends PartialType(CreateFoodOrderDto) {
  @IsNotEmpty()
  food_order_id: any;

  @IsOptional()
  order_declined_by: string;

  @IsOptional()
  @IsObject()
  status_timing?: {
    waiting_for_confirmation?: Date | null;
    cooking?: Date | null;
    packing_processing?: Date | null;
    ready_to_pickup?: Date | null;
    picked?: Date | null;
    declined?: Date | null;
    completed?: Date | null;
    cancelled?: Date | null;
  };
}
