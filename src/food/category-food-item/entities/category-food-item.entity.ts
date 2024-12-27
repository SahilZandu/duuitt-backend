import { Document } from "mongoose";
import {Prop, Schema,SchemaFactory} from "@nestjs/mongoose"
import mongoose from "mongoose"
@Schema({"collection":"category-food-item",timestamps:true})
export class CategoryFood extends Document {

    @Prop({type:mongoose.Types.ObjectId})
    restaurant_id:mongoose.Types.ObjectId
    
    @Prop({type:mongoose.Types.ObjectId})
    category_id:mongoose.Types.ObjectId

    @Prop({type:[mongoose.Types.ObjectId]})
    food_item_id:[mongoose.Types.ObjectId]


}

export const CategoryFoodSchema = SchemaFactory.createForClass(CategoryFood);