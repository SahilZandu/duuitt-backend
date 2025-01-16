import mongoose,{ Document } from "mongoose";
import {Prop, Schema, SchemaFactory} from "@nestjs/mongoose"
@Schema({"collection":"customer-like-restaurant",timestamps:true})
export class CustomerLikeRestaurant extends Document{

  @Prop({type: mongoose.Schema.Types.ObjectId})
   customer_id: mongoose.Schema.Types.ObjectId

   @Prop({type: mongoose.Schema.Types.ObjectId})
   restaurant_id: mongoose.Schema.Types.ObjectId
 }
 export const CustomerLikeRestaurantSchema = SchemaFactory.createForClass(CustomerLikeRestaurant);