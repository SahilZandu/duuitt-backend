import mongoose,{ Document,Types } from 'mongoose';
import { Prop,  SchemaFactory ,Schema} from '@nestjs/mongoose';
@Schema() 
export class ParcelOrder extends Document {
  // @Prop({ type: mongoose.Schema.Types.ObjectId, auto: true })
  // _id: mongoose.Schema.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true })
  customer_id: mongoose.Schema.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Rider' })
  rider_id?: mongoose.Schema.Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Parcel', required: true })
  parcel_id: mongoose.Schema.Types.ObjectId;
  
  @Prop({ type:{}, required: true })
  sender_address:{"primary_address":string,"custom_address":string,landmark:string,name:string,phone:number};


  @Prop({ type: {}, required: true })
  receiver_address: {"primary_address":string,"custom_address":string,landmark:string,name:string,phone:number};;


  @Prop({ type: String, default:null ,enum: ['customer', 'rider'] })
  order_cancel_by?: string;

  @Prop({ type: String ,default:null})
  reason_of_cancellation?: string;

  @Prop({ type: String,default:null, enum: ['avoid_calling', 'dont_ring_bell', 'leave_at_door', 'leave_at_guard'] })
  delivery_instructions?: string;

  @Prop({ type: String,default:null, enum: ['pending', 'accepted', 'rejected', 'delivered'] })
  status?: string;

  @Prop({type:Number,default:null,enum:[1,2,3,4,5]})
  rating_to_rider?:Number;

  @Prop({type:String,default:null})
  rating_review?:String

  @Prop({type:String,default:null})
  tracking_id?:string
  // Add createdAt and updatedAt fields
  @Prop({ type: Date, default: Date.now })
  created_at: Date;

  @Prop({ type: Date, default: Date.now })
  updated_at: Date;
}
export const ParcelOrderSchema = SchemaFactory.createForClass(ParcelOrder);
export const ParcelOrderModel=mongoose.model("ParcelOrderModel",ParcelOrderSchema);
 

