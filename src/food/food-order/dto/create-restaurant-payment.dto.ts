import {
  IsString,
  IsNumber,
  IsDate,
  IsOptional,
  IsEnum,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateRestaurantPaymentDto {
  @IsString()
  vendor_id: string;

  @IsString()
  restaurant_id: string;

  @IsString()
  payout_cycle: string;

  @IsNumber()
  total_week_order: number;

  @Type(() => Date)
  @IsDate()
  payout_date: Date;

  @IsNumber()
  payout_amt: number;

  @IsOptional()
  @IsString()
  utr?: string;

  @IsOptional()
  @IsString()
  transaction_id?: string;

  @IsEnum(['pending', 'paid'])
  status: string;

  @IsArray()
  order_log: {
    order_id: string;
    order_status: string;
    order_date: Date;
    invoice_id: string;
    payment_id?: string;
    refund_id?: string;
  }[];
}
