import mongoose,{ Document } from "mongoose";
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({collection:"dish-item",timestamps:true})
export class DishItem {

@Prop({type:mongoose.Types.ObjectId})
vendor_id?:mongoose.Types.ObjectId

@Prop({type:mongoose.Types.ObjectId})
restaurant_id?:mongoose.Types.ObjectId
    

@Prop({type:mongoose.Types.ObjectId})
dish_category_id?:mongoose.Types.ObjectId

@Prop({type:String})
name:string

@Prop({type:String})
description:string

@Prop({type:String})
base_price:string

@Prop({type:String})
selling_price:string

@Prop({type:String,enum:['full_time','partial_time']})
product_timing:string

@Prop({type:String,enum:['simple','variable']})
product_type:string

@Prop({type:String})
status:string

@Prop({ type: Date, default: Date.now })
createdAt: Date;

@Prop({ type: Date, default: Date.now })
updatedAt: Date;
}
export const DishItemSchema = SchemaFactory.createForClass(DishItem);