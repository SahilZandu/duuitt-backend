// src/h3Polygon/schemas/h3Polygon.schema.ts
import { Schema, Document, model } from 'mongoose';

export interface IH3Polygon extends Document {
  name: string;
  polygon: [number, number][];
  resolution: number;
  hexagons: string[];
  createdAt: Date;
}

export const H3PolygonSchema = new Schema<IH3Polygon>({
  name: { type: String, required: true },
  polygon: { type: [[Number]], required: true },
  resolution: { type: Number, required: true },
  hexagons: { type: [String], required: true },
  createdAt: { type: Date, default: Date.now },
});

// ✅ Export model correctly
export const H3PolygonModel = model<IH3Polygon>('H3Polygon', H3PolygonSchema);
