import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true, expireAfterSeconds: 0 })
export class Banner extends Document {
  @Prop({ type: [String], required: true })
  image_urls: string[];

  @Prop({ default: '' })
  title: string;

  @Prop({ default: '' })
  description: string;

  @Prop({ default: '#FFFFFF' })
  backgroundColor: string;

  @Prop({
    type: [
      {
        name: { type: String, required: true },
        details: { type: String, default: '' },
        image: { type: String, default: null },
      },
    ],
    default: [],
  })
  additional_details: {
    name: string;
    details?: string;
    image?: string;
  }[];

  @Prop({ type: Date, default: null, index: { expireAfterSeconds: 0 } })
  expireAt: Date | null;
}

export const BannerSchema = SchemaFactory.createForClass(Banner);
