import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type WalletDocument = Wallet & Document;

@Schema({ timestamps: true })
export class Wallet {
  @Prop({ required: true, unique: true })
  rider_id: string;

  @Prop({ default: 0 })
  balance: number;

  @Prop({ default: 50 })
  minimum_balance: number;

  @Prop({ default: 0 })
  free_rides_used: number;

  @Prop({ default: 0 })
  total_earnings_today: number; // Earnings for the current day

  @Prop({default: 0})
  total_earnings: number;  // Cumulative earnings

  @Prop({ default: new Date() }) 
  last_updated: Date; // Track last update date

  @Prop({ default: [] })
  transaction_history: {
    amount: number;
    payment_id: string;
    type: 'credit' | 'debit';
    status: 'recharge' | 'completeride';
    reason: string;
    timestamp: Date;
  }[];
}

export const WalletSchema = SchemaFactory.createForClass(Wallet);
