// src/contact/entities/contact.entity.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ContactDocument = Contact & Document;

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

  // Add GST percentage (string or number)
  @Prop({ required: false, default: 0 })
  gst_percentage?: number;

  // Add platform free (string or number)
  @Prop({ required: false, default: 0 })
  platform_free?: number;
}

export const ContactSchema = SchemaFactory.createForClass(Contact);
