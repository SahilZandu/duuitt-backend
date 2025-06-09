import { Document } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose from 'mongoose';
@Schema({ collection: 'menu-food-item', timestamps: true })
export class MenuFoodItem extends Document {
  @Prop({ type: mongoose.Types.ObjectId })
  restaurant_id: mongoose.Types.ObjectId;

  @Prop({ type: mongoose.Types.ObjectId })
  category_id: mongoose.Types.ObjectId;

  // @Prop({type:[mongoose.Types.ObjectId]})
  // dish_item_id:[mongoose.Types.ObjectId]
  @Prop({
    type: [mongoose.Schema.Types.ObjectId],
    default: [],
    ref: 'DishItem',
  })
  dish_item_id: mongoose.Types.ObjectId[]; // ✅ fixed
}

export const MenuFoodItemSchema = SchemaFactory.createForClass(MenuFoodItem);
