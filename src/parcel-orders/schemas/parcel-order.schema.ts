import { Schema } from 'mongoose';

   const ParcelOrder= new Schema({
      _id:{type: Schema.Types.ObjectId},
      customer_id:{type:Schema.Types.ObjectId, ref:'Customer',required:true},
      rider_id:{type:Schema.Types.ObjectId, ref:'Rider'},
      parcel_id:{type:Schema.Types.ObjectId, ref:'Parcel', required:true},
      sender_primary_address:{type:String, required:true},
      sender_secondary_address:{type:String, required:true},
      receiver_primary_address:{type:String, required:true},
      receiver_secondary_address:{type:String, required:true},      
      order_cancel_by:{type:String,enum:['customer','rider']},
      reason_of_cancellation:{type:String},
      delivery_instruction:{type:String,enum:['avoid_calling','dont_ring_bell','leave_at_door','leave_at_guard']},
      status:{type:String,enum:['pending','accepted','rejected','delivered']}
    })
 export default ParcelOrder;

