import mongoose, { Document } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'food-order', timestamps: true })
export class FoodOrder extends Document {
  @Prop({ type: String })
  invoice_no: string;

  @Prop()
  createdAt?: Date;

  @Prop()
  updatedAt?: Date;

  @Prop({ type: mongoose.Schema.Types.ObjectId })
  customer_id: any;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Rider', default: null })
  rider_id: any;

  @Prop({ type: [String], default: [] }) // Changed to string array
  rejected_by_riders?: string[];

  @Prop({
    required: true,
    enum: [
      'waiting_for_confirmation',
      'cooking',
      'packing_processing',
      'ready_to_pickup',
      'picked',
      'declined',
      'completed',
      'cancelled',
      'refund_initiated',
      'refund_completed',
    ],
  })
  status: string;

  @Prop({ type: String, enum: ['vendor', 'customer'] })
  order_declined_by: string;

  @Prop({ type: {} })
  status_timing?: {
    waiting_for_confirmation: Date | null;
    cooking: Date | null;
    packing_processing: Date | null;
    ready_to_pickup: Date | null;
    picked: Date | null;
    declined: Date | null;
    completed: Date | null;
    cancelled: Date | null;
    refund_initiated?: Date | null; // ✅ When refund was initiated
    refund_completed?: Date | null; // ✅ When refund was successfully processed
  };

  @Prop({ type: {} })
  delivery_address: {
    title: string;
    location_id: any;
    address: string;
    address_detail: string;
    landmark: string;
    name: string;
    phone: number;
    geo_location: { lat: string; lng: string };
  };

  @Prop({ type: String })
  addon_notes: string;

  @Prop({ type: {} })
  delivery_instructions: {
    audio: string;
    instructions: [];
  };

  @Prop({ type: Number })
  item_sub_total_amount: number;

  @Prop({ type: Number })
  after_discount_sub_amt: number;

  @Prop({ type: Number, default: 0 })
  small_order_fee: number;

  @Prop({ type: Number })
  total_amount: number;

  @Prop({ type: String })
  coupon_code: string;

  @Prop({ type: Number })
  tax_amount: number;

  @Prop({ type: Number, default: 0 })
  delivery_fee: number;

  @Prop({ type: Number, default: 0 })
  delivery_fee_gst: number;

  @Prop({ type: Number, default: 0 })
  gst_percentage: number;
  @Prop({ type: Number, default: 0 })
  restaurantChargePercentage: number;
  @Prop({ type: Number, default: 0 })
  restaurant_charge_amount: number;

  @Prop({ type: Number })
  coupon_amount: number;

  @Prop({ type: Number })
  packing_fee: number;

  @Prop({ type: String })
  payment_method_id: string;

  @Prop({ type: String })
  payment_status: string;

  @Prop({ type: Number })
  amount_recived: number;

  @Prop({ type: String })
  transaction_id: string;

  @Prop({ type: String })
  order_id: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, required: true })
  restaurant_id: any;

  @Prop({ type: mongoose.Schema.Types.ObjectId, required: true })
  cart_id: any;

  @Prop({ type: String })
  otp: string;

  @Prop({ type: String })
  reason_of_cancellation: string;

  @Prop({ type: Date })
  delivery_time: Date;

  @Prop({ type: Number, default: 0 })
  notified: number;

  @Prop({ type: String })
  distance_from_customer: string;

  @Prop({ type: String })
  dilevery_time: string;

  @Prop({ type: String, default: '20 min' })
  cooking_time: string;

  @Prop({ type: String })
  verification_code: string;

  @Prop({ type: Number })
  refund_amt: number;

  @Prop({ type: String, default: null })
  refund_status: string | null;

  @Prop({ type: Number, default: 0 })
  review_skipped: number;

  @Prop({ type: Number, required: true, default: 0.0 })
  remaining_balance_amt: number;

  @Prop({ type: Number, required: true, default: 0.0 })
  org_pay_amt: number;

  @Prop({ type: Number, required: true, default: 0.0 })
  admin_pay_amt: number;
  @Prop({
    type: [
      {
        food_item_id: mongoose.Schema.Types.ObjectId,
        food_item_name: String,
        food_item_image: String,
        food_item_price: Number,
        varient_id: mongoose.Schema.Types.ObjectId,
        varient_name: String,
        varient_price: Number,
        add_on: String,
        quantity: Number,
        add_on_amount: Number,
        selected_add_on: [
          {
            addon_prod_id: mongoose.Schema.Types.ObjectId,
            addon_name: String,
            addon_price: Number,
            addon_quantity: { type: Number, default: 1 },
            addon_group_id: mongoose.Schema.Types.ObjectId,
          },
        ],
      },
    ],
    _id: false,
  })
  cart_items: [
    {
      food_item_id: mongoose.Schema.Types.ObjectId;
      food_item_name: string;
      food_item_image: string;
      food_item_price: number;
      varient_id: mongoose.Schema.Types.ObjectId;
      varient_name: string;
      varient_price: number;
      add_on: string;
      quantity: number;
      add_on_amount: number;
      selected_add_on: {
        addon_prod_id: mongoose.Schema.Types.ObjectId;
        addon_name: string;
        addon_price: number;
        addon_quantity?: number;
        addon_group_id: mongoose.Schema.Types.ObjectId;
      }[];
    },
  ];

  @Prop({ type: Boolean, default: false })
  is_offer_applied: boolean;

  @Prop({ type: Number, default: 0 })
  original_total_amount: number;

  @Prop({
    type: new mongoose.Schema(
      {
        offer_id: { type: mongoose.Schema.Types.ObjectId },
        coupon_name: String,
        type: String, // this is now correctly interpreted as a field
        start_date: Date,
        end_date: Date,
        coupon_added_date: Date,
        coupon_type: String,
        discount_value: Number,
      },
      { _id: false }, // optional: disables auto _id in subdocument
    ),
    default: {},
  })
  offer_details: {
    offer_id: mongoose.Schema.Types.ObjectId;
    coupon_name: string;
    type: string;
    start_date: Date;
    end_date: Date;
    coupon_added_date: Date;
    coupon_type: string;
    discount_value: number;
  };

  @Prop({ type: Number })
  taste_rating?: number;

  @Prop({ type: Number })
  packaging_rating?: number;

  @Prop({ type: Number })
  value_rating?: number;

  @Prop({ required: false })
  food_review: string;

  @Prop({ required: false })
  food_rating: number;

  @Prop({ type: String, default: 0 })
  arrival_time?: string;
  @Prop({ type: String, default: 0 })
  eta_minutes?: string;

  @Prop({ type: String, default: null })
  cancel_reason_by_rider?: string;

  @Prop({ type: String })
  razorpay_refund_id: string;

  @Prop({ type: String, enum: ['customer', 'vendor', 'rider', 'admin', 'cron_job'], default: null })
  order_cancel_by?: string;
}

export const FoodOrderSchema = SchemaFactory.createForClass(FoodOrder);
