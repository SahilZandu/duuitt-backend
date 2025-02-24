import mongoose from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'dish-item', timestamps: true })
export class DishItem {
  @Prop({ type: mongoose.Types.ObjectId })
  vendor_id?: mongoose.Types.ObjectId;

  @Prop({ type: mongoose.Types.ObjectId })
  restaurant_id?: mongoose.Types.ObjectId;

  @Prop({ type: mongoose.Types.ObjectId })
  dish_category_id?: mongoose.Types.ObjectId;

  @Prop({ type: mongoose.Types.ObjectId })
  dish_id?: mongoose.Types.ObjectId;

  @Prop({ type: String })
  name: string;

  @Prop({ type: String })
  title: string;

  @Prop({ type: Number })
  default_quantity: number;

  @Prop({ type: String })
  image?: string;

  @Prop({ type: String })
  description: string;

  @Prop({ type: String })
  base_price: string;

  @Prop({ type: String })
  selling_price: string;

  @Prop({ type: String, enum: ['full_time', 'partial_time'] })
  product_timing: string;

  @Prop({ type: String, enum: ['simple', 'variable'] })
  product_type: string;

  @Prop({ type: Boolean })
  status: boolean;

  @Prop({ type: String })
  cusine: string;

  @Prop({ type: String, enum: ['veg', 'non-veg', 'egg'] })
  veg_nonveg: string;

  @Prop({ type: String })
  tag: string;

  @Prop({ type: Boolean, default: false })
  recomended: boolean;

  @Prop({ type: Boolean })
  in_stock?: boolean;

  @Prop({
    type: [
      {
        group: String,
        variant: [{ name: String, position: Number, id: String }],
      },
    ],
  })
  variants: [
    {
      group: string;
      variant: [{ name: string; position: number; id: string }];
    },
  ];

  @Prop({ type: [] })
  combinations: [];

  @Prop({ type: Boolean })
  is_price_related: boolean;

  @Prop({
    type: [
      {
        group: String,
        max_selection: Number,
        is_price_related: Boolean,
        addon: [{ name: String, price: Number, position: Number }],
      },
    ],
  })
  addon: [
    {
      group: string;
      max_selection: number;
      is_price_related: boolean;
      addon: [{ name: string; price: number; position: number }];
    },
  ];

  @Prop({ type: [String], default: [] })
  selected_add_on: string[];

  @Prop({ type: Date, default: Date.now })
  createdAt: Date;

  @Prop({ type: Date, default: Date.now })
  updatedAt: Date;
}

export const DishItemSchema = SchemaFactory.createForClass(DishItem);
