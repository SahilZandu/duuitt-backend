// src/distance-rate/distance-rate.service.ts

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { DistanceRate } from './schemas/distance-rate.schema';
import { CreateDistanceRateDto } from './dto/create-distance-rate.dto';
import { UpdateDistanceRateDto } from './dto/update-distance-rate.dto';
import { Contact, ContactDocument } from 'src/contact/entities/contact.entity';

@Injectable()
export class DistanceRateService {
  constructor(
    @InjectModel(DistanceRate.name)
    private readonly distanceRateModel: Model<DistanceRate>,
    @InjectModel(Contact.name) private contactModel: Model<ContactDocument>,
  ) {}

  async create(dto: CreateDistanceRateDto): Promise<DistanceRate | null> {
    // Only one rate card per type (ride, parcel, food)
    const existing = await this.distanceRateModel.findOne({
      distance_rate_type: dto.distance_rate_type,
    });
    if (existing) {
      return null;
    }

    return await this.distanceRateModel.create(dto);
  }

  async findAll(type?: string): Promise<DistanceRate[]> {
    const filter = type ? { distance_rate_type: type } : {};
    return await this.distanceRateModel.find(filter);
  }

  async edit(id: string): Promise<DistanceRate | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return await this.distanceRateModel.findById(id);
  }

  async update(
    id: string,
    dto: UpdateDistanceRateDto,
  ): Promise<DistanceRate | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const current = await this.distanceRateModel.findById(id);
    if (!current) return null;

    // Prevent duplicate per type
    if (dto.distance_rate_type) {
      const duplicate = await this.distanceRateModel.findOne({
        distance_rate_type: dto.distance_rate_type,
        _id: { $ne: id },
      });
      if (duplicate) return null;
    }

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

  async getDistanceRateCardFood(): Promise<any> {
    // Fetch food platform fee (only the first found)
    const foodPlateFormFeeDoc = await this.contactModel.findOne(
      { 'platform_fees.type': 'food' },
      { 'platform_fees.$': 1 }, // only return the matching array element
    );

    // Extract the actual fee object
    const foodPlateFormFee =
      foodPlateFormFeeDoc?.platform_fees?.length > 0
        ? foodPlateFormFeeDoc.platform_fees[0]
        : null;

    // Fetch distance rate card for food
    const distanceRates = await this.distanceRateModel.find({
      distance_rate_type: 'food',
    });

    // Merge both into one response
    return {
      platform_fee: foodPlateFormFee,
      distance_rates: distanceRates,
    };
  }

  async getDistanceRateCardFoodRiderParcel(): Promise<any> {
    // Fetch all distance rates for food, ride, parcel
    const distanceRates = await this.distanceRateModel.find({
      distance_rate_type: { $in: ['food', 'ride', 'parcel'] },
    });

    if (!distanceRates || distanceRates.length === 0) {
      return {
        data: [],
      };
    }

    // Fetch the contact doc with both fees
    const feeDoc = await this.contactModel.findOne(
      { 'platform_fees.type': { $in: ['food', 'rider_parcel'] } },
      { platform_fees: 1 },
    );

    // Convert fees into map { type: feeObj }
    const fees: Record<string, any> = {};
    if (feeDoc?.platform_fees?.length > 0) {
      feeDoc.platform_fees.forEach((f) => {
        fees[f.type] = { type: f.type, fee: f.fee, gst: f.gst };
      });
    }

    // Build response per distance_rate_type
    const grouped = distanceRates.map((rate) => {
      let platformFee = null;
      if (rate.distance_rate_type === 'food') {
        platformFee = fees['food'] || null;
      } else if (
        rate.distance_rate_type === 'ride' ||
        rate.distance_rate_type === 'parcel'
      ) {
        platformFee = fees['rider_parcel'] || null;
      }

      return {
        platform_fee: platformFee,
        distance_rate: rate,
      };
    });

    return grouped;
  }
}
