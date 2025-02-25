import mongoose, { Document, Mongoose } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({ collection: 'cart', timestamps: true })
export class Cart extends Document {
  @Prop({ type: mongoose.Schema.Types.ObjectId })
  restaurant_id: mongoose.Schema.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId })
  user_id: mongoose.Schema.Types.ObjectId;

  @Prop({
    type: [
      {
        food_item_id: mongoose.Schema.Types.ObjectId,
        food_item_price: Number,
        varient_id: mongoose.Schema.Types.ObjectId,
        varient_name: String,
        varient_price: Number,
        add_on: String,
        quantity: Number,
        add_on_amount: Number,
      },
    ],
    _id: false,
  })
  cart_items: [
    {
      food_item_id: mongoose.Schema.Types.ObjectId;
      food_item_price: number;
      varient_id: mongoose.Schema.Types.ObjectId;
      varient_name: string;
      varient_price: number;
      add_on: string;
      quantity: number;
      add_on_amount: number;
    },
  ];

  @Prop({ type: Number })
  sub_total: number;

  @Prop({ type: Number })
  grand_total: number;

  @Prop({
    type: [
      {
        food_item_id: mongoose.Schema.Types.ObjectId,
        add_on_items: [
          { name: String, price: Number, _id: mongoose.Schema.Types.ObjectId },
        ],
      },
    ],
    default: [],
  })
  selected_add_on: {
    food_item_id: mongoose.Schema.Types.ObjectId;
    add_on_items: {
      name: string;
      price: number;
      _id: mongoose.Schema.Types.ObjectId;
    }[];
  }[];
}
export const CartSchema = SchemaFactory.createForClass(Cart);
