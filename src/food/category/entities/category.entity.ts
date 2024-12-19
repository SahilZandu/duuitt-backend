import mongoose,{ Document } from "mongoose";
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({collection:"food-category",timestamps:true})
export class Category  extends Document{

 @Prop({type:mongoose.Types.ObjectId})
 restaurant_id:mongoose.Types.ObjectId

 @Prop({type:String}) 
 name:string
 
 @Prop({type:Boolean})
 status:boolean

}
export const CategorySchema = SchemaFactory.createForClass(Category);