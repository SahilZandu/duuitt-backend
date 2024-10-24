import mongoose,{ Document } from "mongoose";
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
@Schema({collection:"fooditems",timestamps:true})
export class FoodItem  extends Document{
@Prop('name')
name:string

@Prop({type:mongoose.Schema.Types.ObjectId})
restaurant_id:mongoose.Schema.Types.ObjectId

@Prop({type:[String]})
category:[string]

@Prop({type:String})
dish:string

@Prop({type:[String]})
cusine:[string]

@Prop({type:String,enum:["veg",'non-veg']})
vegNonveg: string;

@Prop({type:[String]})
tag:[string]

@Prop({type:String,enum:["active","inactive"]})
status:string

@Prop({type:Boolean})
available:boolean

@Prop({type:Number})
default_price:number

@Prop({type:Number})
price:number

}
