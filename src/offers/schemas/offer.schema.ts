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

  @Prop({ default: false })
  delivery_only: boolean;

  @Prop({ default: false })
  pickup_only: boolean;

  @Prop({ type: Date })
  valid_from: Date;

  @Prop({ type: Date })
  valid_until: Date;

  @Prop({ type: [mongoose.Schema.Types.ObjectId], ref: 'User', default: [] })
  specific_user_ids: mongoose.Schema.Types.ObjectId[];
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
  referral_code: string;

  @Prop({ required: true, enum: ['admin', 'restaurant'], default: 'admin' })
  type: string;

  @Prop({ default: false })
  status: boolean;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: false,
  })
  restaurant_id: mongoose.Schema.Types.ObjectId;

  // @Prop({ type: [mongoose.Schema.Types.ObjectId], ref: 'Vendor', default: [] })
  // vendor_id: mongoose.Schema.Types.ObjectId[];
  @Prop({
    type: [
      {
        vendor_id: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Vendor',
          required: true,
        },
        status: {
          type: String,
          enum: ['pending', 'active', 'deactivate'],
          default: 'pending',
        },
      },
    ],
    default: [],
  })
  vendor_list: {
    vendor_id: mongoose.Schema.Types.ObjectId;
    status: 'pending' | 'active' | 'deactivate';
  }[];

  @Prop({ default: false })
  is_vendor_specific: boolean;

  @Prop({ default: false })
  recommended: boolean;

  @Prop({ type: UsageConditionsSchema })
  usage_conditions: UsageConditions;

  @Prop({ default: 0 })
  max_usage_limit: number;

  @Prop({ default: 0 })
  used_count: number;

  @Prop({ default: false })
  is_vendor_accepted: boolean;
}

export const OfferSchema = SchemaFactory.createForClass(Offer);
OfferSchema.set('timestamps', true);
