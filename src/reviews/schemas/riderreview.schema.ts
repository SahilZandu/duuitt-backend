import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

@Schema()
export class Riderreview extends Document {
  @Prop({ required: true })
  review: string;

  @Prop({ required: true, min: 1, max: 5 })
  rating: number;

  @Prop({ required: true, type: mongoose.Types.ObjectId })
  user_id: mongoose.Types.ObjectId;

  @Prop({ required: true, type: mongoose.Types.ObjectId })
  order_id: mongoose.Types.ObjectId;

  @Prop({ required: true, enum: ['RIDE', 'PARCEL'] })
  type: 'RIDE' | 'PARCEL' ;

  @Prop({ required: true, type: mongoose.Types.ObjectId })
  rider_id: mongoose.Types.ObjectId;
}

export const RiderreviewSchema = SchemaFactory.createForClass(Riderreview);
