// src/h3/h3.controller.ts
import { Controller, Post, Get, Body, Param, Put } from '@nestjs/common';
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

  @Put('polygon/:id')
  async updatePolygon(
    @Param('id') id: string,
    @Body() body: { polygon: [number, number][]; resolution: number },
  ) {
    return this.h3PolygonService.updatePolygon(
      id,
      body.polygon,
      body.resolution,
    );
  }
}
