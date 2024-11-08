import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose,{ Document } from 'mongoose';

@Schema({collection:"chats"})
export class Chat extends Document {

    @Prop({type:mongoose.Schema.Types.ObjectId})
    order_id:mongoose.Schema.Types.ObjectId

    @Prop({type:mongoose.Schema.Types.ObjectId})
    sender_id:mongoose.Schema.Types.ObjectId

    @Prop({type:mongoose.Schema.Types.ObjectId})
    receiver_id:mongoose.Schema.Types.ObjectId

    @Prop({type:String})
    message:string

    @Prop({ type: Date, default: Date.now })
    createdAt: Date;
  
    @Prop({ type: Date, default: Date.now })
    updatedAt: Date;
}
export const ChatSchema = SchemaFactory.createForClass(Chat);