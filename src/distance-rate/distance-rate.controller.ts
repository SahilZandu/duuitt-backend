// src/distance-rate/distance-rate.controller.ts

import {
  Controller,
  Post,
  Get,
  Body,
  Delete,
  Param,
  Query,
} from '@nestjs/common';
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
        message: `A distance rate configuration already exists for type: ${dto.distance_rate_type}.`,
        status: 'error',
      };
    }

    return {
      statusCode: 200,
      data: result,
      message: `Distance rate for ${dto.distance_rate_type} created successfully`,
      status: 'success',
    };
  }

  @Get('list')
  async findAll(@Query('type') type?: string) {
    const result = await this.distanceRateService.findAll(type);
    return {
      statusCode: 200,
      data: result,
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
        statusCode: 404,
        data: null,
        message: `Rate card not found or duplicate config for type: ${dto.distance_rate_type || ''}.`,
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

  @Get('card-food-rate-list')
  async getDistanceRateCardFood() {
    const result = await this.distanceRateService.getDistanceRateCardFood();
    return {
      statusCode: 200,
      data: result,
      message: 'Distance rate card for food retrieved successfully',
      status: 'success',
    };
  }

  @Get('card-foodriderparcel-list')
  async getDistanceRateCardFoodRiderParcel() {
    const result =
      await this.distanceRateService.getDistanceRateCardFoodRiderParcel();
    return {
      statusCode: 200,
      data: result,
      message:
        'Distance rate card for food rider parcel retrieved successfully',
      status: 'success',
    };
  }
}
