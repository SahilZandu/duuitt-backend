import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Wallet, WalletDocument } from './entities/wallet.schema';
import { UpdateWalletDto } from './dto/wallet.dto';

@Injectable()
export class WalletService {
  private readonly MAX_FREE_RIDES = 3;
  private readonly MIN_BALANCE_REQUIRED = 50;

  constructor(
    @InjectModel(Wallet.name) private readonly walletModel: Model<WalletDocument>,
  ) {}
  // get wallet details (if not find create a new cart)
  async getWallet(rider_id: string): Promise<WalletDocument> {
    let wallet = await this.walletModel.findOne({ rider_id }).exec();

    if (!wallet) {
      wallet = new this.walletModel({ 
        rider_id, balance: 0,
        free_rides_used: 0, 
        total_earnings_today: 0,
      });
      await wallet.save();
    }
    
    return wallet;
  }
 
  //update balance according to the business logic
  async updateBalance(dto: UpdateWalletDto): Promise<WalletDocument> {
    const { rider_id, amount, type, status, reason, payment_id } = dto;
    const wallet = await this.getWallet(rider_id);

    if (type === 'debit') {
      if (wallet.free_rides_used < this.MAX_FREE_RIDES) {
        wallet.free_rides_used++;
      } else if (wallet.balance - amount < -this.MIN_BALANCE_REQUIRED) {
        throw new BadRequestException(
          `Insufficient balance. Maintain at least ₹${this.MIN_BALANCE_REQUIRED} to accept more rides.`,
        );
      } else {
        wallet.balance -= amount;
      }
    }

    if (type === 'credit') {
      wallet.balance += amount;
      if (status === 'completeride') {
        wallet.total_earnings_today += amount;
      }
    }

    wallet.transaction_history.push({ amount, payment_id, type, status, reason, timestamp: new Date() });
    await wallet.save();
    return wallet;
  }
 
  //logi for can Accept ride
  async canAcceptRide(rider_id: string): Promise<boolean> {
    const wallet = await this.getWallet(rider_id);
    if (wallet.free_rides_used < this.MAX_FREE_RIDES) return true;
    return wallet.balance >= this.MIN_BALANCE_REQUIRED;
  }

  //get total earning based on the completed ride status 
  async getTotalEarnings(rider_id: string): Promise<number> {
    const wallet = await this.getWallet(rider_id);
    return wallet.total_earnings_today;
  }
}





// 6️⃣ Integrating Wallet in Ride Booking

// async acceptRide(rider_id: string, ride_id: string) {
//     const canAccept = await this.walletService.canAcceptRide(rider_id);
//     if (!canAccept) {
//       throw new BadRequestException('Insufficient balance. Please recharge your wallet.');
//     }
  
//     // Proceed with ride acceptance logic...
//   }



// 7️⃣ Deduct Platform Charge on Ride Completion
// async completeRide(rider_id: string, ride_id: string, paymentMethod: string, fareAmount: number) {
//     const platformCharge = fareAmount * 0.1; // 10% platform charge
  
//     if (paymentMethod === 'app') {
//       // Deduct platform charge first, rider gets paid later
//       await this.walletService.updateBalance({
//         rider_id,
//         amount: platformCharge,
//         type: 'debit',
//         reason: 'Platform charge for ride completion',
//       });
//     } else {
//       // Deduct platform charge from rider's wallet
//       await this.walletService.updateBalance({
//         rider_id,
//         amount: platformCharge,
//         type: 'debit',
//         reason: 'Platform charge for ride completion',
//       });
//     }
  
//     return { message: 'Ride completed successfully' };
//   }
  