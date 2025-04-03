import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type PaymentOrderDocument = PaymentOrder & Document;

@Schema({ timestamps: true })
export class PaymentOrder {
  @Prop({ type: String, required: true })
  order_id: string;

  @Prop({ type: String, required: false })
  razorpay_payment_id?: string; // Marked as optional using "?" in TypeScript

  @Prop({ type: Number, required: true })
  amount: number;

  @Prop({ type: String, required: true })
  currency: string;

  @Prop({
    required: true,
    enum: ['pending', 'completed', 'failed'],
    default: 'pending',
  })
  status: string;
}

export const PaymentOrderSchema = SchemaFactory.createForClass(PaymentOrder);
