import mongoose from 'mongoose';
const { Schema ,Document} = mongoose;
const ParcelSchema = new Schema({
  //_id: { type: Schema.Types.ObjectId },
  weight: { type: Number, required: true },
  type: { type: String, required: true },
  quantity: { type: Number, required: true },
  customer_id: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  // Other fields...
});
const Parcel = mongoose.model('Parcel', ParcelSchema);

 interface ParcelDocument extends Document {
//  _id: string; // Use string to represent ObjectId in TypeScript
  weight: number;
  type: string;
  quantity: number;
}

export  {ParcelSchema, Parcel,ParcelDocument};
