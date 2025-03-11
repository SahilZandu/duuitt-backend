import { Schema, Prop, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema()
export class PurchasedGiftCard extends Document {
  @Prop({ required: true })
  customerId: string;

  @Prop({ required: true })
  giftCardId: string;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: false })
  message?: string;

  @Prop({ required: true, default: false })
  isClaimed: boolean;
}

export const PurchasedGiftCardSchema =
  SchemaFactory.createForClass(PurchasedGiftCard);
