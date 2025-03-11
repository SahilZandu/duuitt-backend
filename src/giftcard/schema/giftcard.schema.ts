import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum GiftCardType {
  BIRTHDAY = 'Birthday',
  ANNIVERSARY = 'Anniversary',
  WEDDING = 'Wedding',
  GET_WELL_SOON = 'Get well soon',
}

@Schema()
export class GiftCard extends Document {
  @Prop({ required: true, enum: GiftCardType })
  type: GiftCardType;

  @Prop({ required: true })
  image: string;
}

export const GiftCardSchema = SchemaFactory.createForClass(GiftCard);
