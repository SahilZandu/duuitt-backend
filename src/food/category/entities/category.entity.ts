import mongoose,{ Document } from "mongoose";
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({collection:"food-category",timestamps:true})
export class Category  extends Document{

 @Prop({type:String}) 
 name:string
 
 @Prop({type:Boolean})
 active:boolean

}
export const CategorySchema = SchemaFactory.createForClass(Category);