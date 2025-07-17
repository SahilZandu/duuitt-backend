import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Review extends Document {
  @Prop({ required: false })
  review: string;

  @Prop({ required: false, min: 1, max: 5 })
  rating: number;

  @Prop({ required: true, type: mongoose.Types.ObjectId, ref: 'Customer' })
  user_id: mongoose.Types.ObjectId;

  @Prop({ required: true, type: mongoose.Types.ObjectId, ref: 'FoodOrder' })
  order_id: mongoose.Types.ObjectId;

  @Prop({ required: true, enum: ['RIDE', 'PARCEL', 'FOOD', 'Food-Rest'] })
  type: 'RIDE' | 'PARCEL' | 'FOOD' | 'Food-Rest';

  @Prop({ type: mongoose.Types.ObjectId, ref: 'Restaurant' })
  restaurant_id: mongoose.Types.ObjectId;

  @Prop({ required: true, type: mongoose.Types.ObjectId })
  rider_id: mongoose.Types.ObjectId;

  @Prop({ type: Boolean })
  review_to_rider: boolean;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ type: Number, min: 1, max: 5 })
  taste_rating?: number;

  @Prop({ type: Number, min: 1, max: 5 })
  packaging_rating?: number;

  @Prop({ type: Number, min: 1, max: 5 })
  value_rating?: number;

  @Prop({ required: false })
  food_review: string;

  @Prop({ required: false, min: 1, max: 5 })
  food_rating: number;

  createdAt: Date; // <-- Add this line
}

export const ReviewSchema = SchemaFactory.createForClass(Review);
