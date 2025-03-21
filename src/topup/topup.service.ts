import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { CheckRideDto } from './dto/check-ride.dto';
import { PurchaseTopUpDto } from './dto/purchase-topup.dto';
import { CreateTopUpDto, TopUpType } from './dto/create-topup.dto';
import mongoose, { Model, Types } from 'mongoose';
import moment from 'moment';
import { TopUp, TopUpDocument } from './schemas/topup.schema';
import { RiderTopUp, RiderTopUpDocument } from './schemas/rider-topup.schema';

@Injectable()
export class TopupService {
    constructor(
        @InjectModel(TopUp.name) private topUpModel: Model<TopUpDocument>,
        @InjectModel(RiderTopUp.name) private riderTopUpModel: Model<RiderTopUpDocument>,
      ) {}

      async createTopUp(dto: CreateTopUpDto) {
        return this.topUpModel.create(dto);
      }
    
      async getTopUpsByType(type?: TopUpType) {
        const filter = type ? { type } : {}; // If type is provided, filter by it
        return this.topUpModel.find(filter);
      }      
    
      async purchaseTopUp(dto: PurchaseTopUpDto) {
        const topUp = await this.topUpModel.findById(dto.topUpId);
        if (!topUp) throw new NotFoundException('Top-up not found');
    
        const expiryDate = moment().add(topUp.validityDays, 'days').toDate();
    
        return this.riderTopUpModel.create({
          riderId: dto.riderId,
          topUpId: dto.topUpId,
          totalRidesLeft: topUp.totalRides,
          expiryDate,
        });
      }
    
      async getPurchaseHistory(riderId: string) {
        return this.riderTopUpModel.find({ riderId }).populate('topUpId');
      }
    
      async canAcceptRide(riderId: string): Promise<boolean> {
        const activeTopUp = await this.riderTopUpModel.findOne({
            riderId: riderId, // Ensure ObjectId format
            expiryDate: { $gt: new Date() }, 
            totalRidesLeft: { $gt: 0 },
        }).lean(); // Use lean() for performance boost
        console.log("activeTopUp :",activeTopUp);
        return Boolean(activeTopUp);
    }
    
    
      async expireTopUps() {
        await this.riderTopUpModel.updateMany(
          { expiryDate: { $lt: new Date() } },
          { totalRidesLeft: 0 },
        );
      }
}
