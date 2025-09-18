import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RestaurantPaymentDocument = RestaurantPayment & Document;

@Schema({ timestamps: true })
export class RestaurantPayment {
  @Prop({ type: Types.ObjectId, ref: 'Vendor', required: true })
  vendor_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true })
  restaurant_id: Types.ObjectId;

  @Prop({ required: true })
  payout_cycle: string; // e.g. "04 Aug 2025 - 10 Aug 2025"

  @Prop({ default: 0 })
  total_week_order: number;

  @Prop({ required: true })
  payout_date: Date; // Every Wednesday

  @Prop({ default: 0 })
  payout_amt: number;

  @Prop({ default: null })
  utr: string; // Unique Transaction Reference

  @Prop({ default: null })
  transaction_id: string;

  @Prop({ default: 'pending', enum: ['pending', 'paid', 'failed'] })
  status: string;

  @Prop([
    {
      order_id: { type: String, required: true },
      order_status: { type: String, required: true },
      order_date: { type: Date, required: true },
      invoice_id: { type: String, required: true },
      payment_id: { type: String, default: '' },
      refund_id: { type: String, default: '' },
    },
  ])
  order_log: {
    order_id: string;
    order_status: string;
    order_date: Date;
    invoice_id: string;
    payment_id: string;
    refund_id: string;
  }[];
}

export const RestaurantPaymentSchema =
  SchemaFactory.createForClass(RestaurantPayment);
