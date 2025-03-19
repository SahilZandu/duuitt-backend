import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type WalletDocument = Wallet & Document;

@Schema({ timestamps: true })
export class Wallet {
  @Prop({ required: true, unique: true })
  rider_id: string;

  @Prop({ default: 0 }) 
  balance: number; // Wallet balance (points)

  @Prop({ default: 50 }) 
  minimum_balance: number; // Minimum balance required to accept a ride

  @Prop({ default: [] })
  transaction_history: {
    amount: number;
    type: 'credit' | 'debit';
    reason: string;
    timestamp: Date;
  }[];
}

export const WalletSchema = SchemaFactory.createForClass(Wallet);
