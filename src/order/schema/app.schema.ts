import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ collection: 'appreviews', timestamps: true })
export class AppSchema extends Document {
  @Prop({ type: String })
  user_id: string;

  @Prop({ type: String })
  type: string;

  @Prop({ type: String })
  feedback: string;

  @Prop({
    type: Number,
    min: 1,
    max: 5,
    required: false,
    default: null,
  })
  rating?: number | null;
}
export const AppReviewSchema = SchemaFactory.createForClass(AppSchema);
