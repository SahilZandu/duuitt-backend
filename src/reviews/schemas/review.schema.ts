import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Review extends Document {
  @Prop({ required: false })
  review: string;

  @Prop({ required: true, min: 1, max: 5 })
  rating: number;

  @Prop({ required: true, type: mongoose.Types.ObjectId })
  user_id: mongoose.Types.ObjectId;

  @Prop({ required: true, type: mongoose.Types.ObjectId })
  order_id: mongoose.Types.ObjectId;

  @Prop({ required: true, enum: ['RIDE', 'PARCEL', 'FOOD'] })
  type: 'RIDE' | 'PARCEL' | 'FOOD';

  @Prop({ type: mongoose.Types.ObjectId })
  restaurant_id: mongoose.Types.ObjectId;

  @Prop({ required: true, type: mongoose.Types.ObjectId })
  rider_id: mongoose.Types.ObjectId;

  @Prop({ type: Boolean })
  review_to_rider: boolean;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);
