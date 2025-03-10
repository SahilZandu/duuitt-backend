import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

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

  @Prop({ required: true, status: Boolean })
  status: boolean;

  @Prop({ required: true })
  restaurant_id: mongoose.Schema.Types.ObjectId;

  @Prop({ required: true, recomended: Boolean })
  recomended: boolean;

  @Prop()
  expiresAt: Date;
}

export const OfferSchema = SchemaFactory.createForClass(Offer);
