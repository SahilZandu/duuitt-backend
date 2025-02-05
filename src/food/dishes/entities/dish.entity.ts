import mongoose,{ Document } from "mongoose";
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({collection:"dish",timestamps:true})
export class Dish extends Document {

    @Prop({type:String})
    name:string
    
}
export const DishSchema = SchemaFactory.createForClass(Dish);