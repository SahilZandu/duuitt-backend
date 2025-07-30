import { PartialType } from '@nestjs/mapped-types';
import { CreateFoodOrderDto } from './create-food-order.dto';
import { IsNotEmpty, IsObject, IsOptional, Matches } from 'class-validator';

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
    refund_initiated?: Date | null; // ✅ When refund was initiated
    refund_completed?: Date | null; // ✅ When refund was successfully processed
  };

  refund_amt?: number;
  refund_status?: 'norefund' | 'initiated' | 'completed';

  @IsOptional()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'arrival_time must be in HH:mm format',
  })
  arrival_time?: string;

  @IsOptional()
  eta_minutes?: string;
}
