import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ collection: 'customers', timestamps: true })
export class Customer extends Document {
  @Prop({ type: Number, required: false })
  phone: number;

  @Prop({ type: Number, required: false })
  otp: number;

  @Prop({ type: String, required: false })
  email: string;

  @Prop({ type: Date, required: false })
  otpExpiresAt: Date;

  @Prop({ type: Date, required: false })
  lastLogin: Date;

  @Prop({ type: String, required: false })
  password?: string;

  @Prop({ type: Boolean, default: false })
  isDeleted?: boolean;

  @Prop({ type: Number, default: 0 })
  noOfTries: number;

  @Prop({
    type: [{ title:String , address:String ,address_detail:String, geo_location:{lat:String,long:String} }],
    required: false,
  })
  addresses:{title:string,address:string,geo_location:{lat:string,long:string}}
  
 
  
  createdAt: Date;

  updatedAt: Date;
}

export const CustomerSchema = SchemaFactory.createForClass(Customer);
