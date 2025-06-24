import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ collection: 'vendors', timestamps: true })
export class Vendor extends Document {
  @Prop({ type: Number, required: false })
  phone: number;

  @Prop({ type: String, required: false })
  name?: string;

  @Prop({ type: Number, required: false })
  otp: number;

  @Prop({ type: String, required: false })
  email: string;

  @Prop({ type: Date, required: false })
  otp_expires_at: Date;

  @Prop({ type: Date, required: false })
  last_login: Date;

  @Prop({ type: String, required: false })
  password?: string;

  @Prop({ type: Boolean, default: false })
  is_deleted?: boolean;

  @Prop({ type: Number, default: 0 })
  no_of_tries: number;

  @Prop({
    type: String,
    enum: ['male', 'female', 'others'],
    required: false,
    default: null,
  })
  gender?: string;

  @Prop({ type: Date, required: false, default: null })
  date_of_birth?: Date;

  @Prop({
    type: [
      {
        name: String,
        phone: Number,
        title: String,
        address: String,
        address_detail: String,
        location_id: String,
        landmark: String,
        geo_location: { lat: String, lng: String },
      },
    ],
    required: false,
  })
  addresses: {
    name: string;
    phone: number;
    title: string;
    address: string;
    address_detail: string;
    landmark: string;
    location_id: string;
    geo_location: { lat: string; lng: string };
  };

  @Prop({ type: { lat: String, lng: String }, required: false })
  geo_location?: { lat: string; lng: string };

  @Prop({ type: String, default: null })
  profile_pic?: string;

  @Prop({
    type: {
      bank_name: String,
      account_number: String,
      ifsc_code: String,
      status: String,
      reason: String,
    },
    default: {
      bank_name: '',
      account_number: '',
      ifsc_code: '',
      status: 'pending',
      reason: '',
    },
    _id: false,
  })
  bank_detail?: {
    bank_name: string;
    account_number: string;
    ifsc_code: string;
    status: string;
    reason: string;
  };

  @Prop({
    type: {
      account_number: String,
      expiration_date: String,
      image: String,
      status: String,
      reason: String,
    },
    default: {
      account_number: '',
      expiration_date: '',
      image: '',
      status: 'pending',
      reason: '',
    },
    _id: false,
  })
  fssai_detail?: {
    account_number: string;
    expiration_date: string;
    image: string;
    status: string;
    reason: string;
  };

  @Prop({
    type: {
      gstn_number: String,
      expiration_date: String,
      image: String,
      status: String,
      reason: String,
    },
    default: {
      gstn_number: '',
      expiration_date: '',
      image: '',
      status: 'pending',
      reason: '',
    },
    _id: false,
  })
  gstn_detail?: {
    gstn_number: string;
    expiration_date: string;
    image: string;
    status: string;
    reason: string;
  };

  @Prop({
    type: { 
      pan_number: String, 
      image: String, 
      status: String, 
      reason: String 
    },
    default: { 
      pan_number: '', 
      image: '', 
      status: 'pending', 
      reason: '' 
    },
    _id: false,
  })
  pan_detail?: { 
    pan_number: string; 
    image: string; 
    status: string; 
    reason: string;
  };

  @Prop({ type: Boolean, default: false })
  is_kyc_completed: boolean;

  @Prop({ type: Boolean, default: true })
  is_active: boolean;

  @Prop({ type: String, default: null })
  device_id?: string;

  @Prop({ type: String, default: null })
  fcm_token: string;

  createdAt: Date;

  updatedAt: Date;
  @Prop({ type: [{ id: Number, name: String, active: Boolean }], _id: false })
  permissions: [{ id: number; name: string; active: boolean }];

  @Prop({ type: String, default: null })
  role: string;
}

export const VendorSchema = SchemaFactory.createForClass(Vendor);