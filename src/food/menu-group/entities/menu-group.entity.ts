import mongoose,{ Document } from "mongoose";
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({collection:"menu-group",timestamps:true})
export class MenuGroup  extends Document{

 @Prop({type:mongoose.Types.ObjectId})
 restaurant_id:mongoose.Types.ObjectId

 @Prop({type:String}) 
 name:string
 
 @Prop({type:Boolean})
 status:boolean

}
export const MenuGroupSchema = SchemaFactory.createForClass(MenuGroup);