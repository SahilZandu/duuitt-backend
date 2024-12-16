import mongoose,{ Document } from "mongoose";
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({collection:"menu-item",timestamps:true})
export class MenuItem {

@Prop({type:mongoose.Types.ObjectId})
vendor_id?:mongoose.Types.ObjectId

@Prop({type:mongoose.Types.ObjectId})
restaurant_id:mongoose.Types.ObjectId

@Prop({type:mongoose.Types.ObjectId})
menu_group_id?:mongoose.Types.ObjectId

@Prop({type:mongoose.Types.ObjectId})
food_item_id:mongoose.Types.ObjectId

@Prop({type:Number})
position:number

@Prop({ type: Date, default: Date.now })
createdAt: Date;

@Prop({ type: Date, default: Date.now })
updatedAt: Date;
}
export const MenuItemSchema = SchemaFactory.createForClass(MenuItem);