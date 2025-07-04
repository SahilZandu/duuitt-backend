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
  time_window_start: string; // e.g. '13:00'

  @Prop()
  time_window_end: string; // e.g. '15:00'

  @Prop({ default: false })
  delivery_only: boolean;

  @Prop({ default: false })
  pickup_only: boolean;

  @Prop({ type: [String], default: [] })
  valid_days: string[]; // ['Monday', 'Friday'] for day-specific usage

  @Prop({ type: Date })
  valid_from: Date;

  @Prop({ type: Date })
  valid_until: Date;

  @Prop({ type: [mongoose.Schema.Types.ObjectId], ref: 'User', default: [] })
  specific_user_ids: mongoose.Schema.Types.ObjectId[]; // Optional targeting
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

  @Prop({ type: UsageConditionsSchema })
  usage_conditions: UsageConditions;

  @Prop({ type: Date })
  expires_at: Date;

  @Prop({ default: 0 })
  max_usage_limit: number; // 0 = unlimited

  @Prop({ default: 0 })
  used_count: number; // Incremented per use
}

export const OfferSchema = SchemaFactory.createForClass(Offer);
OfferSchema.set('timestamps', true);
