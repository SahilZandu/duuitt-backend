import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document,Types } from 'mongoose';

// Define the Parcel schema as a Mongoose schema class
// @Schema({ timestamps: true }) // Optional: Adds createdAt and updatedAt fields
export class Parcel extends Document {
  // @Prop({ type: Types.ObjectId, auto: true })
  // _id: string;

  @Prop({ type: Number, required: true })
  weight: number;

  @Prop({ type: String, required: true })
  type: string;

  @Prop({ type: Number, required: true })
  quantity: number;

  @Prop({ type: Types.ObjectId, ref: 'Customer', required: true })
  customer_id: string;

  // Other fields...

  @Prop({ type: Date, default: Date.now })
  created_at: Date;

  @Prop({ type: Date, default: Date.now })
  updated_at: Date;
}

// Create a Mongoose schema from the Parcel class
export const ParcelSchema = SchemaFactory.createForClass(Parcel);