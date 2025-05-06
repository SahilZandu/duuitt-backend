// import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
// import { Document } from 'mongoose';

// export type WalletDocument = Wallet & Document;

// export enum UserType {
//   RIDER = 'rider',
//   CUSTOMER = 'customer',
//   VENDOR = 'vendor',
// }

// @Schema({ timestamps: true })
// export class Wallet {
//   @Prop({ required: true })
//   created_by: string; // ID of the user who owns the wallet

//   @Prop({ required: true, enum: Object.values(UserType) })
//   user_type: UserType; // Type of user (rider, customer, or vendor)

//   @Prop({ default: 0 })
//   balance: number;

//   @Prop()
//   minimum_balance: number;

//   @Prop()
//   free_rides_used: number;

//   @Prop()
//   deposits: number;  // this is for user_type = "customer"

//   @Prop()
//   duuitt_credits: number; // this is for user_type = "customer"

//   @Prop()
//   total_earnings_today: number; // Earnings for the current day

//   @Prop()
//   total_earnings: number;  // Cumulative earnings

//   // @Prop()
//   // total_earnings_today_without_fair : number; // Earnings for the current day without fare

//   // @Prop()
//   // total_earnings_without_fair : number; // Cumulative earnings without fare

//   @Prop({ default: new Date() })
//   last_updated: Date; // Track last update date

//   @Prop({ default: true }) // true = show balance by default
//   isWalletShow: boolean;

//   @Prop({ default: [] })
//   transaction_history: {
//     amount: number;
//     payment_id?: string;
//     user_type: 'rider' | 'customer' |'vendor';
//     type: 'credit' | 'debit';
//     status: 'recharge' | 'completed' |'deposits' |'duuitt_credits'
//     reason: string;
//     timestamp: Date;
//   }[];
// }

// export const WalletSchema = SchemaFactory.createForClass(Wallet);

// Add By  Shivendra
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

// Document type for the Wallet schema
export type WalletDocument = Wallet & Document;

// Enum to define user types
export enum UserType {
  RIDER = 'rider',
  CUSTOMER = 'customer',
  VENDOR = 'vendor',
}

// Define subdocument schema for earning transactions
export class EarningTransaction {
  @Prop({ required: true })
  amount: number;

  @Prop({ required: true, enum: ['credit', 'debit', 'credit-earning'] })
  type: 'credit' | 'debit' | 'credit-earning';

  @Prop({ required: true })
  reason: string;
  user_type: string;
  status: string; // Add status here
  @Prop({ default: Date.now })
  created_at: Date;

  @Prop()
  payment_id?: string; // Add payment_id as an optional field
}

@Schema({ timestamps: true })
export class Wallet {
  @Prop({ required: true })
  created_by: string; // ID of the user who owns the wallet

  @Prop({ required: true, enum: Object.values(UserType) })
  user_type: UserType; // Type of user (rider, customer, or vendor)

  @Prop({ default: 0 })
  balance: number;

  @Prop()
  minimum_balance: number;

  @Prop()
  free_rides_used: number;

  @Prop()
  deposits: number; // This is for user_type = "customer"

  @Prop()
  duuitt_credits: number; // This is for user_type = "customer"

  @Prop()
  total_earnings_today: number; // Earnings for the current day

  @Prop()
  total_earnings: number; // Cumulative earnings

  @Prop({ default: new Date() })
  last_updated: Date; // Track last update date

  @Prop({ default: true }) // true = show balance by default
  isWalletShow: boolean;

  @Prop({ type: [Object], default: [] })
  transaction_history: {
    amount: number;
    payment_id?: string;
    user_type: 'rider' | 'customer' | 'vendor';
    type: 'credit' | 'debit' | 'credit-earning';
    status: 'recharge' | 'completed' | 'deposits' | 'duuitt_credits';
    reason: string;
    timestamp: Date;
  }[];

  // Only ONE definition now — added strongly typed subdocument for earning transactions
  @Prop({ type: [EarningTransaction], default: [] })
  earning_transaction_history: EarningTransaction[];
}

// Create the Wallet schema using the defined class
export const WalletSchema = SchemaFactory.createForClass(Wallet);
