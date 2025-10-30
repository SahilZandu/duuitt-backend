import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { IsOptional, Matches } from 'class-validator';
import mongoose, { Document, Types, ObjectId } from 'mongoose';
@Schema()
export class Order extends Document {
  // @Prop({ type: mongoose.Schema.Types.ObjectId, required: true })
  // _id: mongoose.Schema.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId })
  rider_id?: mongoose.Schema.Types.ObjectId = null;

  @Prop({ type: Number, required: true })
  weight: number;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true,
  })
  customer_id: mongoose.Schema.Types.ObjectId;

  @Prop({ type: {} })
  sender_address: {
    primary_address: string;
    custom_address: string;
    landmark: string;
    name: string;
    phone: number;
    geo_location: { lat: string; lng: string };
  };

  @Prop({ type: {} })
  receiver_address: {
    primary_address: string;
    custom_address: string;
    landmark: string;
    name: string;
    phone: number;
    geo_location: { lat: string; lng: string };
  };

  @Prop({ type: Date, default: Date.now })
  createdAt: Date;

  @Prop({ type: Date, default: Date.now })
  updatedAt: Date;

  @Prop({ type: {}, required: false })
  billing_detail: {
    delivery_fee: number;
    distance_fee: number;
    discount: number;
    platform_fee: number;
    gst_fee: number;
  };

  @Prop({
    type: String,
    default: 'pending',
    enum: [
      'pending',
      'find-rider',
      'accepted',
      'arrive_to_pick',
      'picked',
      'arrived_to_destination',
      'rejected',
      'completed',
      'cancelled',
      'deleted',
    ],
  })
  status: string = 'pending';

  @Prop({ type: Number, required: false })
  total_amount?: number = null;

  @Prop({ type: Number, required: false })
  admin_commission_amount?: number = null;

  @Prop({ type: Date, default: null })
  customer_pickup_time?: Date;

  @Prop({ type: Number, required: false })
  distance?: number = null;

  @Prop({ type: String, default: 'cash', enum: ['online', 'cash'] })
  payment_mode?: string;

  @Prop({ type: Number, default: null, enum: [1, 2, 3, 4, 5] })
  rating_to_rider?: number;

  @Prop({ type: String, default: null })
  rating_review?: string;

  @Prop({ type: String, default: null })
  name?: string;

  @Prop({ type: String, default: null })
  title?: string;

  @Prop({ type: String, enum: ['ride', 'parcel', 'food'], default: null })
  order_type: string;

  @Prop({ type: [String], default: [] }) // Changed to string array
  rejected_by_riders?: string[];

  @Prop({
    type: {
      sender_otp: { type: Number, default: null },
      receiver_otp: { type: Number, default: null },
      _id: false,
    },
    default: { sender_otp: null, receiver_otp: null },
  })
  parcel_otp?: { sender_otp: number; receiver_otp: number };

  @Prop({ type: String, default: null })
  tracking_id?: string;

  @Prop({ type: String, default: null })
  order_id?: string;

  @Prop({ type: String, default: null })
  customer_feedback?: string;

  @Prop({ type: String, default: null })
  rider_feedback?: string;

  @Prop({ type: Boolean, default: false })
  secure?: boolean;

  feedback: string | null;

  @Prop({ type: String, default: null })
  arrival_time?: string;
  @Prop({ type: String, default: null })
  eta_minutes?: string;

  @Prop({
    type: String,
    enum: ['customer', 'vendor', 'rider', 'admin', 'cron_job'],
    default: null,
  })
  order_cancel_by?: string;

  @Prop({ type: String, default: null })
  cancellation_reason?: string;
}

// Create a Mongoose schema from the Parcel class
export const OrderSchema = SchemaFactory.createForClass(Order);
// Performance indexes for frequent queries
OrderSchema.index({ customer_id: 1, order_type: 1, status: 1, createdAt: -1 });
OrderSchema.index({ rider_id: 1, status: 1, createdAt: -1 });
OrderSchema.index({ createdAt: -1 });
