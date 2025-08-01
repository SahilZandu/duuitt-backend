import { IsNotEmpty, IsMongoId, IsOptional, IsString } from 'class-validator';

export class AcceptFoodOrderDto {
  @IsNotEmpty()
  @IsMongoId()
  food_order_id: string;

  @IsNotEmpty()
  @IsMongoId()
  rider_id: string;

  @IsOptional()
  @IsString()
  cancel_reason_by_rider?: string; // ✅ Now allowed
}
