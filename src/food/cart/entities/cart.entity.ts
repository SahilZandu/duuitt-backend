import mongoose, { Document } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

type CartItemAddon = {
  _id?: string;
  addon_prod_id: mongoose.Schema.Types.ObjectId;
  addon_name: string;
  addon_price: number;
  addon_quantity?: number;
  addon_group_id: mongoose.Schema.Types.ObjectId;
};

type CartItem = {
  _id: mongoose.Schema.Types.ObjectId;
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
  selected_add_on: CartItemAddon[];
};

type OfferDetails = {
  offer_id: mongoose.Schema.Types.ObjectId;
  coupon_name: string;
  type: string;
  start_date: Date;
  end_date: Date;
  coupon_added_date: Date;
  coupon_type: string;
  discount_value: number;
};

@Schema({ collection: 'cart', timestamps: true })
export class Cart extends Document {
  @Prop({ type: mongoose.Schema.Types.ObjectId })
  restaurant_id: mongoose.Schema.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId })
  user_id: mongoose.Schema.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId })
  offer_id: mongoose.Schema.Types.ObjectId;

  @Prop({
    type: [
      {
        _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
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
            _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
            addon_prod_id: mongoose.Schema.Types.ObjectId,
            addon_name: String,
            addon_price: Number,
            addon_quantity: { type: Number, default: 1 },
            addon_group_id: mongoose.Schema.Types.ObjectId,
          },
        ],
      },
    ],
  })
  cart_items: CartItem[];

  @Prop({ type: Number })
  sub_total: number;

  @Prop({ type: Number, default: 0 })
  discount_amount: number;

  @Prop({ type: Number, default: 0 })
  distance_km: number;

  @Prop({ type: Number, default: 0 })
  delivery_fee: number;

  @Prop({ type: Number })
  platformFree: number;

  @Prop({ type: Number })
  gst_percentage: number;

  @Prop({ type: Number })
  tax_amount: number;

  @Prop({ type: Number })
  restaurantChargePercentage: number;

  @Prop({ type: Number })
  restaurant_charge_amount: number;

  @Prop({ type: Number })
  platform_fee: number;

  @Prop({ type: Number, default: 0 })
  small_order_fee: number;

  @Prop({ type: Number })
  grand_total: number;

  @Prop({ type: Number })
  deliveryFree: number;

  @Prop({ type: Number })
  delivery_fee_gst: number;

  @Prop({ type: Number })
  gstRestorentCharges: number;

  @Prop({ type: Number })
  total_pay: number;

  @Prop({ type: Boolean, default: false })
  is_offer_applied: boolean;

  // ✅ FIXED: Use `Schema.Types.Mixed` for full compatibility
  @Prop({ type: mongoose.Schema.Types.Mixed, default: {} })
  offer_details: OfferDetails;
}

export const CartSchema = SchemaFactory.createForClass(Cart);
