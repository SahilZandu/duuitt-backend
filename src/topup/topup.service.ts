import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { CheckRideDto } from './dto/check-ride.dto';
import { PurchaseTopUpDto } from './dto/purchase-topup.dto';
import { CreateTopUpDto, TopUpType } from './dto/create-topup.dto';
import { Model, Types } from 'mongoose';
import { TopUp, TopUpDocument } from './schemas/topup.schema';
import { RiderTopUp, RiderTopUpDocument } from './schemas/rider-topup.schema';
import { Payment, PaymentDocument } from 'src/payment/schemas/payment.schema';
import { PaymentOrder, PaymentOrderDocument } from 'src/payment/schemas/order.schema';
import { PaymentService } from 'src/payment/payment.service';

@Injectable()
export class TopupService {
    constructor(
        @InjectModel(TopUp.name) private topUpModel: Model<TopUpDocument>,
        @InjectModel(RiderTopUp.name) private riderTopUpModel: Model<RiderTopUpDocument>,
        @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
        @InjectModel(PaymentOrder.name) private paymentOrderModel: Model<PaymentOrderDocument>,
        private readonly paymentService: PaymentService,
      ) {}

      async createTopUp(dto: CreateTopUpDto) {
        return this.topUpModel.create(dto);
      }   

      async purchaseTopUp(dto: PurchaseTopUpDto) {
          // let order = null;
          const { razorpay_payment_id } = dto;
          
          const topUp = await this.topUpModel.findById(dto.topUpId);
          console.log("topup :",topUp)
          const { price } = topUp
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
          

          // Create payment order
          // order = await this.paymentService.createOrder({
          //   amount: price,
          //   currency: "INR",
          //   status: true
          // })
          // console.log("order :",order);
          
          // Fetch payment status
          const checkPaymentStatus = await this.paymentModel.findOne({ razorpay_payment_id });
          console.log("checkPaymentStatus",checkPaymentStatus)

          // Allow top-up purchase only if payment is completed
          if (!checkPaymentStatus || checkPaymentStatus.status !== 'completed') {
            throw new BadRequestException('Payment not completed. Cannot purchase top-up.');
          }

          // Mark the purchased top-up as USED for the specific rider
          const riderTopUp = await this.riderTopUpModel.create({
            riderId: dto.riderId,
            topUpId: dto.topUpId,
            razorpay_payment_id,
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




      //old code
      // async getPurchaseHistory(riderId: string) {
      //   // Update expired top-ups
      //   await this.riderTopUpModel.updateMany(
      //       { riderId, expiryDate: { $lt: new Date() }, status: 'used' },
      //       { status: 'active', totalRidesLeft: 0, expiryDate: null } // Expired top-ups reset
      //   );
    
      //   // Return only active (non-expired and in use) top-ups
      //   return this.riderTopUpModel.find({ 
      //       riderId,
      //       expiryDate: { $gt: new Date() }, 
      //       status: 'used'  
      //   }).populate('topUpId');
      // } 
  
      async getPurchaseHistory(riderId: string) {

      //   console.log({
      //     currentDate: new Date(),
      //     expiryDateCondition: new Date(new Date().setUTCHours(23, 59, 59, 999)),
      //     riderId
      // });
        // Step 1: Find expired or fully used top-ups
        const expiredTopUps = await this.riderTopUpModel.find({
            riderId,
            $or: [
                { expiryDate: { $lt: new Date(new Date().setUTCHours(23, 59, 59, 999)) } }, 
                { totalRidesLeft: 0 }
            ],
            status: 'used'
        });
        console.log("expired topup",expiredTopUps);
        console.log(new Date())
    
        // Step 2: Update expired/used-up top-ups to inactive
        if (expiredTopUps.length > 0) {
            await this.riderTopUpModel.updateMany(
                { _id: { $in: expiredTopUps.map(t => t._id) } },
                { status: 'active', totalRidesLeft: 0, expiryDate: null }
            );
    
            // Step 3: Remove riderId from `usedBy` field in `TopUp` model
            await this.topUpModel.updateMany(
                { _id: { $in: expiredTopUps.map(t => t.topUpId) } },
                { $pull: { usedBy: riderId } }
            );
        }
    
        // Step 4: Return only active top-ups that are still valid
        return this.riderTopUpModel.find({
            riderId,
            expiryDate: { $gt: new Date() },
            status: 'used'
        }).populate('topUpId')
        .sort({ createdAt: -1 }); // Sort by createdAt in descending order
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
          _id: 1, title: 1, type: 1, price: 1, totalRides: 1, validityDays: 1, createdAt: 1,
      }).sort({ createdAt: -1 }); // Sort by createdAt   in descending order

        // Step 3: Format and return the top-ups
        return topUps.map(topUp => ({
            _id: topUp._id,
            title: topUp.title,
            type: topUp.type,
            price: topUp.price,
            totalRides: topUp.totalRides,
            validityDays: topUp.validityDays,
            status: 'active', // These are available for the rider
            createdAt: topUp.createdAt // Keep the createdAt date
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
