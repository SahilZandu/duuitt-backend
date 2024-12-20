import mongoose,{ Document } from "mongoose";
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({collection:"fooditems",timestamps:true})
export class FoodItem  extends Document{
@Prop({type:String})
name:string

@Prop({type:mongoose.Schema.Types.ObjectId})
restaurant_id:mongoose.Schema.Types.ObjectId

@Prop({type:String})
image?:string


@Prop({type:String})
dish_type_id:string

@Prop({type:String})
cusine:string

@Prop({type:String,enum:["veg",'non-veg','egg']})
veg_nonveg: string;

@Prop({type:String})
tag:string

@Prop({type:String,enum:["active","inactive"]})
status:string

@Prop({type:Boolean})
available:boolean

@Prop({type:Number})
default_price:number

@Prop({type:Number})
selling_price:number

@Prop({type:String})
description:string

@Prop({type:Boolean, default:false})
recomended:boolean

@Prop({type:Boolean})
in_stock?:boolean

}
export const FoodItemSchema=SchemaFactory.createForClass(FoodItem)