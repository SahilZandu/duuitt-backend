// src/distance-rate/distance-rate.service.ts

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { DistanceRate } from './schemas/distance-rate.schema';
import { CreateDistanceRateDto } from './dto/create-distance-rate.dto';
import { UpdateDistanceRateDto } from './dto/update-distance-rate.dto';

@Injectable()
export class DistanceRateService {
  constructor(
    @InjectModel(DistanceRate.name)
    private readonly distanceRateModel: Model<DistanceRate>,
  ) {}

  async create(dto: CreateDistanceRateDto): Promise<DistanceRate | null> {
    // Check if a distance rate with the same max_distance already exists
    const existingRate = await this.distanceRateModel.findOne({
      max_distance: dto.max_distance,
    });

    if (existingRate) {
      // If duplicate found, return null or throw a custom error depending on your use case
      return null;
    }

    // Create if not found
    return await this.distanceRateModel.create(dto);
  }

  async findAll(): Promise<DistanceRate[]> {
    return await this.distanceRateModel.find();
  }

  async edit(id: string): Promise<DistanceRate> {
    return await this.distanceRateModel.findById(id);
  }

  async update(
    id: string,
    dto: UpdateDistanceRateDto,
  ): Promise<DistanceRate | null> {
    // Fetch the current record
    const current = await this.distanceRateModel.findById(id);
    if (!current) return null; // ID not found

    // If max_distance is not being updated, allow update
    if (
      dto.max_distance === undefined ||
      dto.max_distance === current.max_distance
    ) {
      return await this.distanceRateModel.findByIdAndUpdate(id, dto, {
        new: true,
      });
    }

    // Check if another record (not current) has the same max_distance
    const duplicate = await this.distanceRateModel.findOne({
      max_distance: dto.max_distance,
      _id: { $ne: id },
    });

    if (duplicate) return null; // Conflict with another record

    // No conflict, proceed to update
    return await this.distanceRateModel.findByIdAndUpdate(id, dto, {
      new: true,
    });
  }

  async delete(id: string): Promise<any> {
    if (!Types.ObjectId.isValid(id)) {
      return {
        statusCode: 400,
        message: 'Invalid ID format',
        status: 'error',
        data: null,
      };
    }

    const deleted = await this.distanceRateModel.findByIdAndDelete(id);

    if (!deleted) {
      return {
        statusCode: 404,
        message: 'Distance rate not found',
        status: 'error',
        data: null,
      };
    }

    return {
      statusCode: 200,
      message: 'Distance rate deleted successfully',
      status: 'success',
      data: deleted,
    };
  }
}
