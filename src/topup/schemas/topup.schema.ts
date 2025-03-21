import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { TopUpType } from '../dto/create-topup.dto';

export type TopUpDocument = HydratedDocument<TopUp>;

@Schema({ timestamps: true })
export class TopUp {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true, enum: TopUpType })
  type: TopUpType;

  @Prop({ required: true })
  price: number;

  @Prop({ required: true })
  totalRides: number;

  @Prop({ required: true })
  validityDays: number;
}

export const TopUpSchema = SchemaFactory.createForClass(TopUp);
