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
    return this.h3PolygonModel.find().lean();
  }

  getH3Index(lat: number, lng: number, resolution: number): string {
    return h3.geoToH3(lat, lng, resolution);
  }

  getHexBoundary(h3Index: string): [number, number][] {
    return h3.h3ToGeoBoundary(h3Index, true) as [number, number][];
  }
  async updatePolygon(
    id: string,
    newPolygon: [number, number][],
    resolution: number,
  ): Promise<IH3Polygon> {
    // Ensure polygon is closed
    const closedPolygon = [...newPolygon];
    if (
      closedPolygon[0][0] !== closedPolygon[closedPolygon.length - 1][0] ||
      closedPolygon[0][1] !== closedPolygon[closedPolygon.length - 1][1]
    ) {
      closedPolygon.push(closedPolygon[0]);
    }

    // Wrap in 3D array (h3-js expects number[][][])
    const nestedPolygon: number[][][] = [closedPolygon];

    const hexagons = h3.polyfill(nestedPolygon, resolution);

    return this.h3PolygonModel.findByIdAndUpdate(
      id,
      {
        polygon: closedPolygon,
        resolution,
        hexagons,
      },
      { new: true },
    );
  }
}
