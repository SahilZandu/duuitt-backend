import mongoose,{ Schema,Document } from 'mongoose';

   const ParcelOrderSchema= new Schema({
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
     interface ParcelOrder extends Document {
      _id: string;
      customer_id: string; // Use ObjectId if you are using MongoDB ObjectIds
      rider_id?: string; // Optional field
      parcel_id: string; // Use ObjectId if you are using MongoDB ObjectIds
      sender_primary_address: string;
      sender_secondary_address: string;
      receiver_primary_address: string;
      receiver_secondary_address: string;
      order_cancel_by?: 'customer' | 'rider'; // Optional field
      reason_of_cancellation?: string; // Optional field
      delivery_instruction?: 'avoid_calling' | 'dont_ring_bell' | 'leave_at_door' | 'leave_at_guard'; // Optional field
      status?: 'pending' | 'accepted' | 'rejected' | 'delivered'; // Optional field
    }    

 export  {ParcelOrder,ParcelOrderSchema};

