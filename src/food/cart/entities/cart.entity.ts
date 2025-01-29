import mongoose,{ Document } from "mongoose";
import { Prop,Schema,SchemaFactory } from "@nestjs/mongoose";
@Schema({"collection":"cart",timestamps:true})
export class Cart extends Document
 {
    @Prop({type:mongoose.Schema.Types.ObjectId})
    restaurant_id:mongoose.Schema.Types.ObjectId

    @Prop({type:mongoose.Schema.Types.ObjectId})
    user_id:mongoose.Schema.Types.ObjectId

    @Prop({type:[{ food_item_id:mongoose.Schema.Types.ObjectId,
                   food_item_price:Number,
                   varient_id:mongoose.Schema.Types.ObjectId,
                   varient_name:String,
                   varient_price:Number,
                   add_on:String,
                   sub_total:Number,
                   quantity:Number,
                   add_on_amount:Number,
                   grand_total:Number
    }],_id: false})
    cart_items:[{
                   food_item_id:mongoose.Schema.Types.ObjectId,
                   food_item_price:number,
                   varient_id:mongoose.Schema.Types.ObjectId,
                   varient_name:string,
                   varient_price:number,
                   add_on:string,
                   sub_total:number,
                   quantity:number,
                   add_on_amount:number,
                   grand_total:number
    }]

 }
 export const CartSchema=SchemaFactory.createForClass(Cart);