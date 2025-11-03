import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true, expireAfterSeconds: 0 })
export class Banner extends Document {
  @Prop({ type: [String], required: false })
  image_urls: string[];

  @Prop({ default: '' })
  title: string;

  @Prop({ default: '' })
  description: string;

  @Prop({ default: '#FFFFFF' })
  backgroundColor: string;

  @Prop({ default: '#FFFFFF' })
  backgroundColorText: string;

  @Prop({
    type: [
      {
        name: { type: String, required: false },
        details: { type: String, default: null },
        image: { type: String, default: null },
        box_type: { type: String, default: null },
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

  @Prop({
    type: {
      height: { type: String, default: '100%' },
      width: { type: String, default: '22%' },
    },
    default: { height: '100%', width: '22%' },
  })
  image_size: {
    height: string;
    width: string;
  };

  @Prop({ type: String, default: 'active' })
  status: string;
}

export const BannerSchema = SchemaFactory.createForClass(Banner);
