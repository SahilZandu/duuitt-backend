import { IsArray, IsDateString, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CartItemDto {

  @IsNotEmpty()
  food_item_id:any; // MongoDB ObjectId as string

  @IsNumber()
  @Min(0)
  food_item_price: number;


  @IsNotEmpty()
  varient_id: any; // MongoDB ObjectId as string

  @IsString()
  @IsNotEmpty()
  varient_name: string;

  @IsNumber()
  @Min(0)
  varient_price: number;

  @IsString()
  @IsOptional()
  add_on: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNumber()
  @Min(0)
  add_on_amount: number;
}

export class CreateFoodOrderDto {
  @IsString()
  @IsNotEmpty()
  invoice_no: string;


  @IsOptional()
  customer_id: any;

  @IsEnum(['waiting_for_confirmation', 'cooking', 'packing_processing', 'ready_to_pickup', 'declined', 'completed'])
  status: string;

  @IsOptional()
  @IsNumber()
  item_sub_total_amount: number;

  @IsOptional()
  @IsNumber()
  after_discount_sub_amt: number;

  @IsNumber()
  @Min(0)
  total_amount: number;

  @IsOptional()
  @IsString()
  coupon_code: string;

  @IsNumber()
  @Min(0)
  tax_amount: number;

  @IsOptional()
  @IsNumber()
  coupon_amount: number;

  @IsNumber()
  @Min(0)
  packing_fee: number;

  @IsOptional()
  @IsString()
  payment_method_id: string;

  @IsOptional()
  @IsNumber()
  amount_recived: number;

  @IsOptional()
  @IsString()
  transaction_id: string;

  @IsOptional()
  @IsString()
  order_id: string;

  @IsNotEmpty()
  restaurant_id: any;

  @IsOptional()
  @IsString()
  otp: string;

  @IsOptional()
  @IsString()
  reason_of_cancellation: string;

  @IsOptional()
  @IsDateString()
  delivery_time: string;

  @IsOptional()
  @IsNumber()
  order_type: number;

  @IsOptional()
  @IsString()
  ordered_at: string;

  @IsOptional()
  @IsNumber()
  notified: number;

  @IsOptional()
  @IsString()
  distance_from_customer: string;

  @IsOptional()
  @IsString()
  dilevery_time: string;

  @IsOptional()
  @IsString()
  cooking_time: string;

  @IsOptional()
  @IsString()
  verification_code: string;

  @IsOptional()
  @IsNumber()
  refund_amt: number;

  @IsOptional()
  @IsString()
  refund_status: string;

  @IsOptional()
  @IsNumber()
  review_skipped: number;

  @IsNumber()
  @Min(0)
  remaining_balance_amt: number;

  @IsNumber()
  @Min(0)
  org_pay_amt: number;

  @IsNumber()
  @Min(0)
  admin_pay_amt: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CartItemDto)
  cart_items: CartItemDto[];
}
