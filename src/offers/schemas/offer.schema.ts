import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose,{ Document } from 'mongoose';

@Schema()
export class Offer extends Document {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true })
  discount: number;

  @Prop({ required: true, enum: ['active', 'inactive'], default: 'active' })
  status: string;

  @Prop({ required: true })
  restaurant_id: mongoose.Schema.Types.ObjectId;

  @Prop({ required: true, enum: ['recommended', 'activated'] })
  type: string;

  @Prop({ required: true, enum: ['percentage', 'rate'] })
  discount_type: string;
}

export const OfferSchema = SchemaFactory.createForClass(Offer);
