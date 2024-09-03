import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ collection: 'customers', timestamps: true })
export class Customer extends Document {
  @Prop({ type: String, required: false })
  phone: string;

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
    type: [{ title:String , address:String }],
    required: false,
  })
  addresses:{title:string,address:string}
  
  @Prop({type:{lat: String, long: String},required:false})
  current_location:{lat:string,long:string} 
  
  createdAt: Date;

  updatedAt: Date;
}

export const CustomerSchema = SchemaFactory.createForClass(Customer);
