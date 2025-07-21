// src/food/vendor/entities/banner.schema.ts

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true, expireAfterSeconds: 0 })
export class Banner extends Document {
  @Prop({ type: [String], required: true })
  image_urls: string[];

  @Prop({ default: '' })
  title: string;

  @Prop({ type: Date, default: null, index: { expireAfterSeconds: 0 } })
  expireAt: Date | null; // This auto-deletes after expireAt
}

export const BannerSchema = SchemaFactory.createForClass(Banner);
