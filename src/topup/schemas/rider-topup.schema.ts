import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Types } from 'mongoose';

//purchased topups
export type RiderTopUpDocument = HydratedDocument<RiderTopUp>;

export enum RiderTopUpStatus {
  ACTIVE = 'active',
  EXPIRED = 'expired',
  USED = 'used',
}

@Schema({ timestamps: true })
export class RiderTopUp {
  @Prop({ type: Types.ObjectId, required: true, ref: 'Rider' })
  riderId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true, ref: 'TopUp' })
  topUpId: Types.ObjectId;

  @Prop({ required: true })
  totalRidesLeft: number;

  @Prop({ required: true })
  expiryDate: Date;

  @Prop({ required: true, enum: RiderTopUpStatus, default: RiderTopUpStatus.ACTIVE })
  status: RiderTopUpStatus;

  @Prop({ type: String, required: false }) // Optional Razorpay payment ID
  razorpay_payment_id?: string;
}

export const RiderTopUpSchema = SchemaFactory.createForClass(RiderTopUp);
