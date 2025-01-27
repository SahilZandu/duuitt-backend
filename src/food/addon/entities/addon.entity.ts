import mongoose,{ Document } from "mongoose";
import {Prop, Schema,SchemaFactory} from "@nestjs/mongoose"
@Schema({"collection":"addon","timestamps":true})
export class Addon extends Document {

  @Prop({type:mongoose.Schema.Types.ObjectId})
  restaurant_id:mongoose.Schema.Types.ObjectId

  @Prop({type:mongoose.Schema.Types.ObjectId})
  food_item_id:mongoose.Schema.Types.ObjectId   
  
  @Prop({type:String})
  group_name:string

  @Prop({type:Boolean})
  is_price_related:boolean

  @Prop({type:[{name:String,price:Number,position:Number}]})
  addon:[{name:string,price:number,position:number}]

}
export const AddonSchema=SchemaFactory.createForClass(Addon);