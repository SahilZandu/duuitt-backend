import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class DistanceRate extends Document {
  @Prop({
    type: [
      {
        min_distance: { type: Number, required: true },
        max_distance: { type: Number, required: true },
        rate_per_km: { type: Number, required: true },
      },
    ],
    required: true,
  })
  slabs: {
    min_distance: number;
    max_distance: number;
    rate_per_km: number;
  }[];

  @Prop({ required: true, type: Number })
  base_fare: number; // e.g. ₹11

  @Prop({ required: true, type: Number })
  time_fare_per_min: number; // e.g. ₹0.52/min

  // @Prop({ required: true, type: Number })
  // platform_fee: number; // e.g. ₹1.5

  @Prop({ required: true, type: Number })
  wait_time_per_min: number; // e.g. ₹1/min

  @Prop({ required: true, type: Number })
  wait_time_max: number; // e.g. ₹15

  @Prop({ required: true, type: Number })
  cancellation_min: number; // e.g. ₹0

  @Prop({ required: true, type: Number })
  cancellation_max: number; // e.g. ₹24

  @Prop({ required: true, type: String })
  night_start: string; // "22:00" (10:00 PM)

  @Prop({ required: true, type: String })
  night_end: string; // "06:00" (6:00 AM)

  @Prop({ required: true, type: Number })
  night_increase_percent: number; // 40 (%)

  // @Prop({ type: Number, default: 0 })
  // surge_percent: number; // dynamic, can be set to 0 or any %

  @Prop({ required: true, type: Number })
  gst_percentage: number; // 10 (%)

  @Prop({ required: true, type: Number })
  admin_commission_percent: number; // 20 (%)

  @Prop({
    required: true,
    type: String,
    enum: ['ride', 'parcel', 'food'],
  })
  distance_rate_type: string;
}

export const DistanceRateSchema = SchemaFactory.createForClass(DistanceRate);
