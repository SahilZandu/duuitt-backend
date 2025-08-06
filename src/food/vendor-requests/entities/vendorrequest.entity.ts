import { Prop, SchemaFactory, Schema } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
@Schema({ collection: 'vendor-requests', timestamps: true })
export class VendorRequest extends Document {
  //  @Prop({type:mongoose.Types.ObjectId})
  //  reference_id:mongoose.Types.ObjectId

  @Prop({ type: mongoose.Types.ObjectId, ref: 'vendors' })
  vendor_id: mongoose.Types.ObjectId;

  @Prop({ type: mongoose.Types.ObjectId, ref: 'restaurants' })
  restaurant_id: mongoose.Types.ObjectId;

  @Prop({
    type: String,
    enum: [
      'profile_update',
      'bank_detail',
      'gstn_detail',
      'pan_detail',
      'fssai_detail',
      'menu_item_update',
      'food_item_update',
      'restaurant_profile',
    ],
  })
  type: string;
  @Prop({ type: String, enum: ['pending', 'approved', 'declined'] })
  status: string;

  restaurant_profile: {
    status: string;
    reason?: string;
  };

  // ✅ NEW: This allows storing flexible restaurant update data
  @Prop({ type: mongoose.Schema.Types.Mixed })
  request: Record<string, any>;

  @Prop({ type: String, default: null })
  reason?: string;
}
export const VendorRequestSchema = SchemaFactory.createForClass(VendorRequest);
