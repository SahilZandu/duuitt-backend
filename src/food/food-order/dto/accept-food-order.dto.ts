import { IsNotEmpty, IsMongoId } from 'class-validator';

export class AcceptFoodOrderDto {
  @IsNotEmpty()
  @IsMongoId()
  food_order_id: string;

  @IsNotEmpty()
  @IsMongoId()
  rider_id: string;
}
