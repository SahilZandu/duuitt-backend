import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose,{ Document } from 'mongoose';
@Schema()
export class CancelledOrders extends Document{
 
    @Prop({ type: mongoose.Schema.Types.ObjectId })
    user_id: mongoose.Schema.Types.ObjectId;

    @Prop({type:mongoose.Schema.Types.ObjectId})
    order_id:mongoose.Schema.Types.ObjectId

    @Prop({type:String})
    reason_of_cancellation:string

    @Prop({type:String})
    user_type:string
    
    @Prop({type:String})
    order_type:string

    @Prop({ type: Date, default: Date.now })
    createdAt: Date;
  
    @Prop({ type: Date, default: Date.now })
    updatedAt: Date;
}
export const CancelledOrdersSchema = SchemaFactory.createForClass(CancelledOrders);
