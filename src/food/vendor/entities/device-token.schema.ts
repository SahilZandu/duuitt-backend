// src/vendor/entities/device-token.schema.ts

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import mongoose from 'mongoose';

export type DeviceTokenDocument = DeviceToken & Document;

@Schema({ timestamps: true })
export class DeviceToken {
  @Prop({ type: mongoose.Schema.Types.ObjectId })
  vendorteam_id: mongoose.Types.ObjectId;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true,
  })
  restaurant_id: mongoose.Types.ObjectId;

  @Prop({ required: true })
  device_id: string;

  @Prop({ required: true })
  fcm_token: string;

  @Prop({ default: 'unknown' })
  device_type: string; // optional: 'android', 'ios', 'web'
}

export const DeviceTokenSchema = SchemaFactory.createForClass(DeviceToken);
