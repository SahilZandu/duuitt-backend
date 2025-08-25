import { Prop, SchemaFactory, Schema } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
@Schema({ collection: 'rider-requests', timestamps: true })
export class RiderRequest extends Document {
  @Prop({ type: mongoose.Types.ObjectId, ref: 'riders' })
  rider_id: mongoose.Types.ObjectId;

  @Prop({
    type: String,
    enum: [
      'vehicle_info',
      'vehicle_license',
      'rc',
      'aadhar',
      'pan',
      // 'pcc',
      'vehicle_insurance',
      'bank_detail',
    ],
  })
  type: string;
  @Prop({ type: String, enum: ['pending', 'approved', 'declined'] })
  status: string;
}
export const RiderRequestSchema = SchemaFactory.createForClass(RiderRequest);
