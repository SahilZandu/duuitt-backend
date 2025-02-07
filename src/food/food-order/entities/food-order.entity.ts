import mongoose,{Document} from "mongoose"
import {Prop,Schema,SchemaFactory} from "@nestjs/mongoose"
export class FoodOrder  extends Document{

    @Prop({type:[{ food_item_id:mongoose.Schema.Types.ObjectId,
        food_item_price:Number,
        varient_id:mongoose.Schema.Types.ObjectId,
        varient_name:String,
        varient_price:Number,
        add_on:String,
        quantity:Number,
        add_on_amount:Number,
}],_id: false})
cart_items:[{
        food_item_id:mongoose.Schema.Types.ObjectId,
        food_item_price:number,
        varient_id:mongoose.Schema.Types.ObjectId,
        varient_name:string,
        varient_price:number,
        add_on:string,
        quantity:number,
        add_on_amount:number,
        
}]

}
