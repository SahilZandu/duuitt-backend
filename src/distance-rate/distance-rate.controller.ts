// src/distance-rate/distance-rate.controller.ts

import { Controller, Post, Get, Body, Delete, Param } from '@nestjs/common';
import { DistanceRateService } from './distance-rate.service';
import { CreateDistanceRateDto } from './dto/create-distance-rate.dto';
import { UpdateDistanceRateDto } from './dto/update-distance-rate.dto';

@Controller('distance-rate')
export class DistanceRateController {
  constructor(private readonly distanceRateService: DistanceRateService) {}

  @Post('create')
  async create(@Body() dto: CreateDistanceRateDto) {
    const result = await this.distanceRateService.create(dto);

    if (!result) {
      return {
        statusCode: 409,
        data: null,
        message: 'Distance rate with the same max_distance already exists',
        status: 'error',
      };
    }

    return {
      statusCode: 200,
      data: result,
      message: 'Distance rate created successfully',
      status: 'success',
    };
  }

  @Get('list')
  async findAll() {
    const slabs = await this.distanceRateService.findAll();
    return {
      statusCode: 200,
      data: slabs,
      message: 'success',
      status: 'success',
    };
  }

  @Get('edit/:id')
  async edit(@Param('id') id: string) {
    const result = await this.distanceRateService.edit(id);
    return {
      statusCode: 200,
      data: result,
      message: 'success',
      status: 'success',
    };
  }

  @Post('update/:id')
  async update(@Param('id') id: string, @Body() dto: UpdateDistanceRateDto) {
    const updated = await this.distanceRateService.update(id, dto);

    if (!updated) {
      return {
        statusCode: 409,
        data: null,
        message:
          'Another distance rate with the same max_distance already exists or ID not found',
        status: 'error',
      };
    }

    return {
      statusCode: 200,
      data: updated,
      message: 'Distance rate updated successfully',
      status: 'success',
    };
  }

  @Delete('delete/:id')
  async delete(@Param('id') id: string) {
    return this.distanceRateService.delete(id);
  }
}
