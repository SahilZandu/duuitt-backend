// src/h3Polygon/h3Polygon.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { H3PolygonSchema } from './schemas/h3Polygon.schema';
import { H3PolygonService } from './h3Polygon.service';
import { H3Controller } from './h3Poly.controller';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'H3Polygon', schema: H3PolygonSchema }]),
  ],
  controllers: [H3Controller],
  providers: [H3PolygonService],
})
export class H3PolygonModule {}
