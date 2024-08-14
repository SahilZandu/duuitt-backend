import mongoose, { Document } from 'mongoose';
const { Schema } = mongoose;
const ParcelSchema = new Schema({
  weight: { type: Number, required: true },
  type: { type: String, required: true },
  quantity: { type: Number, required: true },
  customer_id: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
  // Other fields...
});

interface Parcel extends Document {
  weight: number;
  type: string;
  quantity: number;
}

export { ParcelSchema, Parcel };
