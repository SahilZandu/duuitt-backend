import {
  IsObject,
  IsArray,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
  IsBoolean,
  Allow,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Optional } from '@nestjs/common';
class GeoLocation {
  @IsNotEmpty()
  lat: string;

  @IsNotEmpty()
  lng: string;
}

export class AddOnDto {
  @IsOptional()
  @IsNotEmpty()
  addon_prod_id: string;

  @IsOptional()
  @IsNotEmpty()
  addon_group_id: string;

  // ✅ Allow unexpected extra fields to avoid whitelist errors
  @Allow()
  _id?: string;

  @Allow()
  addon_name?: string;

  @Allow()
  addon_price?: number;

  @Allow()
  food_item_name?: string;

  @Allow()
  food_item_image?: string;

  // ✅ Add this line to allow addon_quantity
  @Allow()
  addon_quantity?: number;
}
export class CartItemDto {
  @IsOptional()
  _id?: string;

  @IsNotEmpty()
  food_item_id: any; // MongoDB ObjectId as string

  @IsNumber()
  @Min(0)
  food_item_price: number;

  @IsOptional()
  varient_id: any; // MongoDB ObjectId as string

  @IsOptional()
  varient_name: string;

  @IsOptional()
  varient_price: number;

  @IsOptional()
  add_on: string;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsOptional()
  add_on_amount: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddOnDto)
  selected_add_on?: AddOnDto[];

  @Allow() // 👈 Accept unknown properties
  food_item_name?: string;

  @Allow()
  food_item_image?: string;
}
class AddressDto {
  @IsOptional()
  _id: any;

  @IsOptional()
  title: string;

  @IsOptional()
  location_id: any;

  @IsNotEmpty()
  address: string;

  @IsOptional()
  address_detail: string;

  @IsOptional()
  landmark?: string;

  @IsOptional()
  name?: string;

  @IsOptional()
  phone: number;

  @IsObject()
  @ValidateNested()
  @Type(() => GeoLocation) // Use class-transformer to convert plain object to GeoLocationDto
  geo_location: GeoLocation;
}
class OfferDetailsDto {
  @IsNotEmpty()
  offer_id: any;

  @IsNotEmpty()
  @IsString()
  coupon_name: string;

  @IsOptional()
  @IsString()
  type: string;

  @IsOptional()
  @IsDateString()
  start_date: string;

  @IsOptional()
  @IsDateString()
  end_date: string;

  @IsOptional()
  @IsDateString()
  coupon_added_date: string;

  @IsOptional()
  @IsString()
  coupon_type: string;

  @IsOptional()
  @IsNumber()
  discount_value: number;
}

export class CreateFoodOrderDto {
  @IsString()
  @IsOptional()
  invoice_no: string;

  @IsNotEmpty()
  cart_id: any;

  @IsOptional()
  customer_id: any;

  @IsIn(
    [
      'waiting_for_confirmation',
      'cooking',
      'packing_processing',
      'ready_to_pickup',
      'picked',
      'declined',
      'completed',
      'cancelled',
    ],
    {
      message:
        'Order status must be one of the following: waiting_for_confirmation, cooking, packing_processing, ready_to_pickup,picked, declined, completed',
    },
  )
  status: string;

  @IsOptional()
  @IsIn(['vendor', 'customer'], {
    message: 'Order can be cancelled by vendor or customer',
  })
  order_declined_by: string;

  @IsOptional()
  @IsNumber()
  item_sub_total_amount: number;

  @IsOptional()
  @IsNumber()
  after_discount_sub_amt: number;

  @IsOptional()
  small_order_fee: number;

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
  delivery_fee: number;
  @IsOptional()
  @IsNumber()
  delivery_fee_gst: number;
  @IsOptional()
  @IsNumber()
  gst_percentage: number;
  @IsOptional()
  @IsNumber()
  restaurantChargePercentage: number;
  @IsOptional()
  @IsNumber()
  restaurant_charge_amount: number;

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
  @IsString()
  payment_status: string;

  @IsOptional()
  @IsNumber()
  amount_recived: number;

  @IsOptional()
  @IsString()
  transaction_id: string;

  @IsOptional()
  @IsString()
  order_id: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true }) // Ensures each element in the array is a string
  rejected_by_riders?: string[];

  @IsNotEmpty()
  restaurant_id: any;

  @IsOptional()
  rider_id: any;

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

  @IsObject({ message: "Receiver's address must be an object" })
  @ValidateNested()
  @Type(() => AddressDto)
  delivery_address: AddressDto;

  @IsOptional()
  addon_notes: string;

  @IsOptional()
  delivery_instructions: {
    audio: string;
    instructions: [];
  };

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

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => OfferDetailsDto)
  offer_details?: OfferDetailsDto;

  @IsOptional()
  taste_rating?: number;

  @IsOptional()
  packaging_rating?: number;

  @IsOptional()
  value_rating?: number;

  @IsOptional()
  @IsString()
  food_review: string;

  @IsOptional()
  food_rating: number;

  @IsOptional()
  @IsBoolean()
  is_offer_applied?: boolean;

  @IsOptional()
  @IsNumber()
  original_total_amount?: number;

  @IsOptional()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'arrival_time must be in HH:mm format',
  })
  arrival_time?: string;

  @IsOptional()
  eta_minutes?: string;
}
