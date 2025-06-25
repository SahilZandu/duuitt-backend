import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

@Schema()
export class UsageConditions {
  @Prop({ default: false })
  new_users_only: boolean;

  @Prop()
  min_order_value: number;

  @Prop({ default: false })
  first_order_of_day: boolean;

  @Prop()
  specific_category: string;

  @Prop({ default: false })
  one_time_per_user: boolean;

  @Prop()
  time_window_start: string;

  @Prop()
  time_window_end: string;

  @Prop({ default: false })
  delivery_only: boolean;

  @Prop({ default: false })
  pickup_only: boolean;
}

const UsageConditionsSchema = SchemaFactory.createForClass(UsageConditions);

@Schema()
export class Offer extends Document {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true, enum: ['percentage', 'price'] })
  discount_type: string;

  @Prop()
  discount_price: number;

  @Prop()
  discount_percentage: number;

  @Prop()
  referral_code: string;

  @Prop({ default: false })
  status: boolean;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: false })
  restaurant_id: mongoose.Schema.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' })
  vendor_id: mongoose.Schema.Types.ObjectId;

  @Prop({ default: false })
  is_vendor_specific: boolean;

  @Prop({ default: false })
  recomended: boolean;

  // @Prop()
  // expiresAt: Date;

  @Prop({ type: UsageConditionsSchema })
  usage_conditions: UsageConditions;
}

export const OfferSchema = SchemaFactory.createForClass(Offer);
OfferSchema.set('timestamps', true); 