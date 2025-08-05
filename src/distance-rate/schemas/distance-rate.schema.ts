// src/distance-rate/schemas/distance-rate.schema.ts

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class DistanceRate extends Document {
  @Prop({ required: true, type: Number })
  max_distance: number;

  @Prop({ required: true, type: Number })
  rate_per_km: number;
}

export const DistanceRateSchema = SchemaFactory.createForClass(DistanceRate);
