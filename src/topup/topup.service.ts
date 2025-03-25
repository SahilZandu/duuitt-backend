import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { CheckRideDto } from './dto/check-ride.dto';
import { PurchaseTopUpDto } from './dto/purchase-topup.dto';
import { CreateTopUpDto, TopUpType } from './dto/create-topup.dto';
import { Model, Types } from 'mongoose';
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

      async purchaseTopUp(dto: PurchaseTopUpDto) {
          const topUp = await this.topUpModel.findById(dto.topUpId);
          if (!topUp) throw new NotFoundException('Top-up not found');
      
          const expiryDate = new Date();

          switch(topUp.type) {
            case 'day':
              expiryDate.setDate(expiryDate.getDate() + 1);
              break;
            case 'week':
              expiryDate.setDate(expiryDate.getDate() + 7);
              break;
            case 'month':
              expiryDate.setDate(expiryDate.getDate() + 30);
              break;
            default:
              throw new BadRequestException('Invalid top-up type');
          }
          // Mark the purchased top-up as USED for the specific rider
          const riderTopUp = await this.riderTopUpModel.create({
            riderId: dto.riderId,
            topUpId: dto.topUpId,
            totalRidesLeft: topUp.totalRides,
            expiryDate,
            status: 'used', // Mark as used when purchased
          });

          // Step 2: Add riderId to `usedBy` field in TopUp model
        await this.topUpModel.findByIdAndUpdate(
          dto.topUpId,
          { $addToSet: { usedBy: dto.riderId } }, // Ensures no duplicate rider entries
          { new: true }
      );

          return riderTopUp;
      }
   
      async getPurchaseHistory(riderId: string) {
        // Update expired top-ups
        await this.riderTopUpModel.updateMany(
            { riderId, expiryDate: { $lt: new Date() }, status: 'used' },
            { status: 'active', totalRidesLeft: 0, expiryDate: null } // Expired top-ups reset
        );
    
        // Return only active (non-expired and in use) top-ups
        return this.riderTopUpModel.find({ 
            riderId,
            expiryDate: { $gt: new Date() }, 
            status: 'used'  
        }).populate('topUpId');
      }
    
      async getTopUpsForRider(riderId: string, type?: TopUpType) {
        console.log(riderId, type);

        // Step 1: Find all active top-ups for the rider in `riderTopUpModel`
        const riderTopUps = await this.riderTopUpModel.find(
            { riderId, status: 'active' },
            { topUpId: 1 }
        );

        // Extract active top-up IDs
        const activeTopUpIds = new Set(riderTopUps.map(rtu => rtu.topUpId.toString()));

        // Step 2: Find top-ups in `topUpModel`
        const filter: any = {
            $or: [
                { _id: { $in: [...activeTopUpIds] } },  // Top-ups with active status in `riderTopUpModel`
                { usedBy: { $nin: [riderId] } }        // Top-ups not yet used by the rider
            ]
        };

        if (type) {
            filter.type = type;
        }

        const topUps = await this.topUpModel.find(filter, {
            _id: 1, title: 1, type: 1, price: 1, totalRides: 1, validityDays: 1
        });

        // Step 3: Format and return the top-ups
        return topUps.map(topUp => ({
            _id: topUp._id,
            title: topUp.title,
            type: topUp.type,
            price: topUp.price,
            totalRides: topUp.totalRides,
            validityDays: topUp.validityDays,
            status: 'active', // These are available for the rider
        }));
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
}
