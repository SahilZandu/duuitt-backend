import mongoose from 'mongoose';
const { Schema } = mongoose;
const ParcelSchema=new Schema({
  _id:{type:Schema.Types.ObjectId,required:true},
  weight:{type:Number,required:true},
  type:{type:String,required:true},
  quantity:{type:Number,required:true},
});

const Parcel=mongoose.model('Parcel',ParcelSchema);

export  {Parcel, ParcelSchema};
