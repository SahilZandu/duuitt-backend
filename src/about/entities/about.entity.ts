import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class About extends Document {
  @Prop({ required: true, enum: ['vendor', 'rider', 'customer'], unique: true })
  type: string;

  @Prop({ type: String })
  terms_and_conditions: string;

  @Prop({ type: String })
  privacy_policy: string;

  @Prop({ type: String })
  open_source_library: string;
}

export const AboutSchema = SchemaFactory.createForClass(About);
