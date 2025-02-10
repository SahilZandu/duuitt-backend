import mongoose,{Document} from "mongoose"
import {Prop,Schema,SchemaFactory} from "@nestjs/mongoose"
@Schema({collection:"food-order",timestamps:true})
export class FoodOrder  extends Document{

        @Prop({ type:String })
        invoice_no: string;

        @Prop({type:mongoose.Schema.Types.ObjectId})
        customer_id: any;
      
        @Prop({
          required: true,
          enum: ['waiting_for_confirmation', 'cooking', 'packing_processing', 'ready_to_pickup', 'declined', 'completed'],
        })
        status: string;
      
        // @Prop({ required: true })
        // ip_address: string;
      
        // @Prop()
        // cooking_instructions_text: string;
      
        // @Prop()
        // audio_filename: string;
      
        // @Prop()
        // cooking_instructions_audio: string;
      
        @Prop({type:Number})
        item_sub_total_amount: number;
      
        @Prop({type:Number})
        after_discount_sub_amt: number;
      
        @Prop({ type:Number})
        total_amount: number;
      
        @Prop({type:String})
        coupon_code: string;
      
        @Prop({ type:Number })
        tax_amount: number;
      
        @Prop({type:Number})
        coupon_amount: number;
      
        @Prop({type:Number })
        packing_fee: number;
      
        @Prop({type:String})
        payment_method_id: string;
      
        @Prop({type:Number})
        amount_recived: number;
      
        @Prop({type:String})
        transaction_id: string;
      
        @Prop({type:String})
        order_id: string;
      
        @Prop({type:mongoose.Schema.Types.ObjectId, required: true })
        restaurant_id:any;
      
        @Prop({type:String})
        otp: string;
      
        @Prop({type:String})
        reason_of_cancellation: string;
      
        @Prop({type:Date})
        delivery_time: Date;
      
        @Prop({type:Number})
        order_type: number;
      
        @Prop({type:String})
        ordered_at: string;
      
        @Prop({type:Number, default: 0 })
        notified: number;
      
        @Prop({type:String})
        distance_from_customer: string;
      
        @Prop({type:String})
        dilevery_time: string;
      
        @Prop({type:String})
        cooking_time: string;
      
        @Prop({type:String})
        verification_code: string;
      
        @Prop({type:Number})
        refund_amt: number;
      
        @Prop({type:String, default: 'norefund' })
        refund_status: string;
      
        @Prop({ type:Number, default: 0 })
        review_skipped: number;
      
        @Prop({ type:Number,required: true, default: 0.00 })
        remaining_balance_amt: number;
      
        @Prop({ type:Number, required: true, default: 0.00 })
        org_pay_amt: number;
      
        @Prop({type:Number, required: true, default: 0.00 })
        admin_pay_amt: number;
      
    @Prop({type:[{ 
        food_item_id:mongoose.Schema.Types.ObjectId,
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

export const FoodOrderSchema=SchemaFactory.createForClass(FoodOrder)
