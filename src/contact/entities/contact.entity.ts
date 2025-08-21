// src/contact/entities/contact.entity.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ContactDocument = Contact & Document;

class PlatformFee {
  @Prop({ required: true })
  type: string; // e.g. "rider_parcel" | "food"

  @Prop({ required: false, default: 0 })
  fee: number;
  @Prop({ required: false, default: 0 })
  gst: number;
}

@Schema({ timestamps: true })
export class Contact {
  @Prop({ required: true })
  email: string;

  @Prop({ required: true })
  phone: string;

  @Prop()
  address?: string;

  @Prop()
  whatsapp_number?: string;

  // // Add GST percentage (string or number)
  // @Prop({ required: false, default: 0 })
  // gst_percentage?: number;

  // // Add platform free (string or number)
  // @Prop({ required: false, default: 0 })
  // platform_free?: number;

  // Array of platform fees
  @Prop({
    type: [
      {
        type: { type: String, required: true },
        fee: { type: Number, required: true, default: 0 },
        gst: { type: Number, required: true, default: 0 }, // 👈 added gst
      },
    ],
    default: [],
  })
  platform_fees: {
    type: string;
    fee: number;
    gst: number;
  }[];

  // 🆕 Small order settings
  @Prop({ required: false, default: 0 })
  small_order_fee: number; // fee applied for small orders

  @Prop({ required: false, default: 0 })
  small_order_min_amount: number; // threshold amount for small order fee
}

export const ContactSchema = SchemaFactory.createForClass(Contact);
