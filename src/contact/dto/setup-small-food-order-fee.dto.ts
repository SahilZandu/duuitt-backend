// setup-small-food-order-fee.dto.ts

import {
  IsNumber,
  Min,
  IsNotEmpty,
  IsOptional,
  IsMongoId,
} from 'class-validator';

export class SetupSmallFoodOrderFeeDto {
  @IsOptional()
  @IsMongoId()
  contact_id?: string;

  @IsNumber({}, { message: 'Small order fee must be a number' })
  @Min(0, { message: 'Small order fee cannot be negative' })
  @IsNotEmpty({ message: 'Small order fee is required' })
  small_order_fee: number;

  @IsNumber({}, { message: 'Minimum order amount must be a number' })
  @Min(0, { message: 'Minimum order amount cannot be negative' })
  @IsNotEmpty({ message: 'Minimum order amount is required' })
  small_order_min_amount: number;
}
