import mongoose, { Document } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'cart', timestamps: true })
export class Cart extends Document {
  @Prop({ type: mongoose.Schema.Types.ObjectId })
  restaurant_id: mongoose.Schema.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId })
  user_id: mongoose.Schema.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId })
  offer_id: mongoose.Schema.Types.ObjectId;

  @Prop({
    type: [
      {
        _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
        food_item_id: mongoose.Schema.Types.ObjectId,
        food_item_name: String,
        food_item_image: String,
        food_item_price: Number,
        varient_id: mongoose.Schema.Types.ObjectId,
        varient_name: String,
        varient_price: Number,
        add_on: String,
        quantity: Number,
        add_on_amount: Number,
        selected_add_on: [
          {
            _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
            addon_prod_id: mongoose.Schema.Types.ObjectId,
            addon_name: String,
            addon_price: Number,
            addon_group_id: mongoose.Schema.Types.ObjectId,
          },
        ],
      },
    ],
    // _id: false,
  })
  cart_items: [
    {
      _id: mongoose.Schema.Types.ObjectId;
      food_item_id: mongoose.Schema.Types.ObjectId;
      food_item_name: string;
      food_item_image: string;
      food_item_price: number;
      varient_id: mongoose.Schema.Types.ObjectId;
      varient_name: string;
      varient_price: number;
      add_on: string;
      quantity: number;
      add_on_amount: number;
      selected_add_on: [
        {
          addon_prod_id: mongoose.Schema.Types.ObjectId;
          addon_name: string;
          addon_price: number;
          addon_group_id: mongoose.Schema.Types.ObjectId;
        },
      ];
    },
  ];

  @Prop({ type: Number })
  sub_total: number;

  @Prop({ type: Number })
  grand_total: number;

  @Prop({ type: Number })
  platformFree: number;

  @Prop({ type: Number })
  deliveryFree: number;

  @Prop({ type: Number })
  gstRestorentCharges: number;

  @Prop({ type: Number })
  total_pay: number;
}

export const CartSchema = SchemaFactory.createForClass(Cart);
