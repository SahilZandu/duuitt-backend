import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument} from 'mongoose';
import { TopUpType } from '../dto/create-topup.dto';
import { Mongoose } from 'mongoose';
import mongoose from 'mongoose';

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

  @Prop({ type: [{ type: mongoose.Types.ObjectId, ref: 'Rider' }], default: [] }) // Array of Rider IDs
  usedBy: mongoose.Types.ObjectId[];
  createdAt: Date; // ✅ Mongoose will auto-generate this
  updatedAt: Date;
}

export const TopUpSchema = SchemaFactory.createForClass(TopUp);
