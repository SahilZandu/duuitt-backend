import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
@Schema({ collection: 'team-members', timestamps: true })
export class Team extends Document {
  @Prop({ type: mongoose.Types.ObjectId })
  vendor_id?: mongoose.Types.ObjectId;

  @Prop({ type: mongoose.Types.ObjectId })
  restaurant_id?: mongoose.Types.ObjectId;

  @Prop({ type: String, required: false })
  first_name: string;

  @Prop({ type: String, required: false })
  last_name: string;

  @Prop({ type: String })
  email: string;

  @Prop({ type: Number })
  phone: number;

  @Prop({ type: { id: Number, name: String, active: Boolean }, _id: false })
  roles: { id: number; name: string; active: boolean };

  @Prop({ type: [{ id: Number, name: String, active: Boolean }], _id: false })
  permissions: [{ id: number; name: string; active: boolean }];

  @Prop({ type: Boolean })
  is_active?: boolean;

  @Prop({ type: String, default: null })
  profile_pic?: string;

  @Prop({ type: String, default: null })
  device_id?: string;

  @Prop({ type: String, default: null })
  fcm_token: string;

  @Prop({ type: Date, required: false, default: null })
  date_of_birth?: Date;

  @Prop({
    type: String,
    enum: ['male', 'female', 'others'],
    required: false,
    default: null,
  })
  gender?: string;

  @Prop({ type: Date, required: false })
  otp_expires_at: Date;

  @Prop({ type: Number, required: false })
  otp: number;
  @Prop({ type: String, required: false })
  password?: string;

  @Prop({ type: String, default: null })
  role: string;
  @Prop({ type: String, required: false })
  name?: string;
}
export const TeamSchema = SchemaFactory.createForClass(Team);
