import { Document, Types } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({ collection: 'admin', timestamps: true })
export class Admin extends Document {
  @Prop({ type: String })
  name: string;

  @Prop({ type: String })
  email: string;

  @Prop({ type: Number })
  phone: number;

  @Prop({ type: String })
  password: string;

  @Prop({ type: String })
  type: string;

  // Role is optional, defaults to null
  @Prop({
    type: Types.ObjectId,
    ref: 'Role',
    default: null,
    validate: {
      validator: (v) => v === null || Types.ObjectId.isValid(v),
      message: (props) => `${props.value} is not a valid ObjectId!`,
    },
  })
  role: Types.ObjectId | null;

  @Prop({ default: true })
  isActive: boolean;
}
export const AdminSchema = SchemaFactory.createForClass(Admin);
