// src/food/vendor/entities/banner.schema.ts

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Banner extends Document {
  @Prop({ type: [String], required: true }) // Multiple images
  image_urls: string[];
  
  // @Prop({ type: Types.ObjectId, required: true, ref: 'Restaurant' })
  // restaurant_id: Types.ObjectId;
  
  @Prop({ default: '' })
  title: string;
}

export const BannerSchema = SchemaFactory.createForClass(Banner);
