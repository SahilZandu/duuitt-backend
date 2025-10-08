import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Permission extends Document {
  @Prop({ required: true, unique: true })
  name: string; // e.g., "view_customers", "manage_orders"

  @Prop({ required: true })
  type: string; // e.g., "admin", "user", "vendor"
}

export const PermissionSchema = SchemaFactory.createForClass(Permission);
