import mongoose, { Document } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { GlobalValidation } from 'src/common/validations/validations';
import { IsNotEmpty, IsOptional, Validate } from 'class-validator';
@Schema({ collection: 'restaurants', timestamps: true })
export class Restaurant extends Document {
  @Prop({ type: mongoose.Schema.Types.ObjectId })
  vendor_id?: mongoose.Schema.Types.ObjectId;

  @Prop({ type: String, required: true })
  name: string;

  @IsNotEmpty()
  @Prop({ type: String, required: true })
  about: string;

  @IsNotEmpty()
  @Prop({ type: String, required: true })
  address: string;

  @Prop({ type: String, required: false })
  landmark: string;

  @IsNotEmpty()
  @Prop({ type: Number, required: true })
  phone: number;

  @IsNotEmpty()
  @Prop({ type: String, required: true })
  email: string;

  @IsNotEmpty()
  @Prop({ type: String })
  date_of_founding: string;

  @IsNotEmpty()
  @Prop({ type: String, required: true, enum: ['veg', 'non-veg'] })
  veg_non_veg: string;

  @IsNotEmpty()
  @Prop({ type: Number })
  minimum_order_value: number;

  @Prop({ type: Boolean, default: true })
  is_online: boolean;

  @Prop({ type: String })
  reason_to_offline: string;

  @Prop({ type: [String] })
  assets: string[];

  @Prop({ type: [String] })
  extras: string[];

  @Prop({ type: String })
  remarks: string;

  @Prop({ type: String })
  banner: string;

  @Prop({
    type: Object,
    default: () => ({
      is_all_day: false, // Default value for is_all_day
      all_days: { outlet_status: false, timings: [] }, // Default empty array for all_days
      specified: [
        // Default empty object for specified days

        { outlet_status: true, timings: [] },
        { outlet_status: true, timings: [] },
        { outlet_status: true, timings: [] },
        { outlet_status: true, timings: [] },
        { outlet_status: true, timings: [] },
        { outlet_status: true, timings: [] },
        { outlet_status: true, timings: [] },
      ],
    }),
  })
  timings?: {
    is_all_day: boolean;
    all_days?: {
      outlet_status: boolean;
      timings: {
        is_edit_delete: boolean;
        open_times: string;
        close_time: string;
      }[];
    };
    specified?: [
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Monday
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Tuesday
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Wednesday
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Thursday
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Friday
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Saturday
      {
        outlet_status: boolean;
        timings: {
          days_of_week: number;
          is_edit_delete: boolean;
          open_times: string;
          close_time: string;
        }[];
      }, // Sunday
    ];
  };

  @Prop({ default: null })
  deletedAt: Date | null; // Track soft deletion

  @Prop({ type: String })
  lat: string;
  @Prop({ type: Number, default: 0 })
  gst_percentage?: number;

  @Prop({ type: Number, default: 0 })
  restaurant_charge?: number;

  @Prop({ type: Number, default: 0 })
  minimum_order_preparation_time?: number;

  @Prop({ type: String })
  lng: string;
  // type:String,default:'Point',
  // coordinates: {type: [Number],default: [0.0000, 0.0000]}
  @Prop({
    type: { type: String, default: 'Point' },
    coordinates: { type: [], default: [0, 0] },
  })
  location: { type: string; coordinates: [] };

  @Prop({ default: 0 })
  taste_rating_avg: number;

  @Prop({ default: 0 })
  packaging_rating_avg: number;

  @Prop({ default: 0 })
  value_rating_avg: number;

  @Prop({ default: 0 })
  food_rating_avg: number;

  @Prop({ default: 0 })
  total_food_reviews: number;

  @Prop({ default: 0 })
  admin_commission: number;

  @Prop({ default: 0 })
  total_org_amt: number;

  @Prop({
    type: [
      {
        amount: { type: Number },
        status: { type: String },
        date: { type: Date },
        order_id: { type: String },
        invoice_no: { type: String },
        transaction_id: { type: String },
        transaction_type: { type: String },
        payment_method: { type: String },
        refund_id: { type: String },
      },
    ],
    default: [],
  })
  payment_logs?: any[];

  @Prop({
    type: String,
    enum: ['pending', 'approved', 'declined'],
    default: 'approved',
  })
  approval_request: 'pending' | 'approved' | 'declined';
}
export const RestaurantSchema = SchemaFactory.createForClass(Restaurant);
RestaurantSchema.index({ location: '2dsphere' });
