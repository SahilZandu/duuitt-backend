// src/h3Polygon/h3Polygon.service.ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import h3 from 'h3-js';
import { IH3Polygon } from './schemas/h3Polygon.schema';

@Injectable()
export class H3PolygonService {
  constructor(
    @InjectModel('H3Polygon')
    private readonly h3PolygonModel: Model<IH3Polygon>,
  ) {}

  async generatePolygon(
    name: string,
    polygon: [number, number][],
    resolution: number,
  ): Promise<IH3Polygon> {
    const hexagons = h3.polyfill(polygon, resolution);

    const h3Polygon = new this.h3PolygonModel({
      name,
      polygon,
      resolution,
      hexagons,
    });

    return h3Polygon.save();
  }

  async getAllPolygons(): Promise<IH3Polygon[]> {
    // return (await this.h3PolygonModel
    //   .find()
    //   .sort({ createdAt: -1 })
    //   .lean()) as IH3Polygon[];
    const polygons = await this.h3PolygonModel
      .find()
      .sort({ createdAt: -1 })
      .lean();
    return polygons as unknown as IH3Polygon[];
  }

  getH3Index(lat: number, lng: number, resolution: number): string {
    return h3.geoToH3(lat, lng, resolution);
  }

  getHexBoundary(h3Index: string): [number, number][] {
    return h3.h3ToGeoBoundary(h3Index, true) as [number, number][];
  }

  async getPolygonById(id: string): Promise<IH3Polygon | null> {
    // return (await this.h3PolygonModel.findById(id).lean()) as IH3Polygon | null;
    const polygon = await this.h3PolygonModel.findById(id).lean();
    return polygon as unknown as IH3Polygon | null;
  }

  async deletePolygon(id: string) {
    return this.h3PolygonModel.findByIdAndDelete(id);
  }
  async updatePolygon(id: string, updateData: Partial<IH3Polygon>) {
    return this.h3PolygonModel.findByIdAndUpdate(id, updateData, { new: true });
  }

  async getPolygonsOnly(): Promise<
    { name: string; polygon: [number, number][] }[]
  > {
    return this.h3PolygonModel
      .find({}, { name: 1, polygon: 1 })
      .sort({ createdAt: -1 })
      .lean();
  }
}
