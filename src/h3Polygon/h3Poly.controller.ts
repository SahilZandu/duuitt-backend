// src/h3/h3.controller.ts
import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Delete,
  Put,
} from '@nestjs/common';
import { H3PolygonService } from './h3Polygon.service';

@Controller('h3')
export class H3Controller {
  constructor(private readonly h3PolygonService: H3PolygonService) {}

  // Create polygon + generate hexagons
  @Post('polygon')
  async createPolygon(
    @Body()
    body: {
      name: string;
      polygon: [number, number][];
      resolution: number;
    },
  ) {
    return this.h3PolygonService.generatePolygon(
      body.name,
      body.polygon,
      body.resolution,
    );
  }

  // Get all polygons
  @Get('polygons')
  async getPolygons() {
    return this.h3PolygonService.getAllPolygons();
  }

  // Get H3 index of a point
  @Post('point')
  getPointH3(@Body() body: { lat: number; lng: number; resolution: number }) {
    return this.h3PolygonService.getH3Index(
      body.lat,
      body.lng,
      body.resolution,
    );
  }

  @Get('polygon/:id')
  async getPolygonById(@Param('id') id: string) {
    return this.h3PolygonService.getPolygonById(id);
  }

  @Delete('polygon/:id')
  async deletePolygon(@Param('id') id: string) {
    return this.h3PolygonService.deletePolygon(id);
  }

  @Post('hex-boundary')
  getHexBoundary(@Body() body: { h3Index: string }) {
    return this.h3PolygonService.getHexBoundary(body.h3Index);
  }

  @Put('polygon/:id')
  async updatePolygon(
    @Param('id') id: string,
    @Body()
    body: { name?: string; polygon?: [number, number][]; resolution?: number },
  ) {
    return this.h3PolygonService.updatePolygon(id, body);
  }
  @Get('get-polygon-only')
  async getPolygonsOnly() {
    return this.h3PolygonService.getPolygonsOnly();
  }
}
