import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type TempOtpDocument = TempOtp & Document;

@Schema({ timestamps: true })
export class TempOtp {
  @Prop()
  phone?: string;

  @Prop()
  email?: string;

  @Prop({ required: true })
  otp: number;

  @Prop({ required: true })
  otpExpiresAt: Date;

  @Prop()
  password?: string;

  @Prop({ required: true, enum: ['customer', 'rider', 'vendor'] })
  type: string;
}

export const TempOtpSchema = SchemaFactory.createForClass(TempOtp);
