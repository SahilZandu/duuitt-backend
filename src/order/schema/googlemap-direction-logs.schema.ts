import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ collection: 'googlemap_direction_logs', timestamps: true })
export class GoogleMapDirectionLog extends Document {
  @Prop({ type: String, required: true, index: true })
  orderId: string;

  @Prop({ type: String, required: true })
  type: string;

  @Prop({ type: String, required: true })
  apiName: string;
}

export const GoogleMapDirectionLogSchema = SchemaFactory.createForClass(
  GoogleMapDirectionLog,
);
