import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true, collection: 'request_logs' })
export class RequestLog extends Document {
  @Prop({ required: true })
  method: string;

  @Prop({ required: true })
  url: string;

  @Prop({ type: Number, required: true })
  statusCode: number;

  @Prop({ type: Number, required: true })
  responseTimeMs: number;

  @Prop({ type: Object })
  query?: Record<string, any>;

  @Prop({ type: Object })
  params?: Record<string, any>;

  @Prop({ type: Object })
  body?: Record<string, any>;

  @Prop({ type: Object })
  responseData?: any; // can store the full response body or message

  @Prop()
  ip?: string;

  @Prop()
  userId?: string;
}

export const RequestLogSchema = SchemaFactory.createForClass(RequestLog);
