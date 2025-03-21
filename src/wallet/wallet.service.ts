import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Wallet, WalletDocument } from './entities/wallet.schema';
import { UpdateWalletDto } from './dto/wallet.dto';
import * as cron from 'node-cron';

@Injectable()
export class WalletService {
  private readonly MAX_FREE_RIDES = 3;
  private readonly MIN_BALANCE_REQUIRED = 50;

  constructor(
    @InjectModel(Wallet.name) private readonly walletModel: Model<WalletDocument>,
  ) {}; // Schedule the reset when service starts

  // get wallet details (if not find create a new cart)
  async getWallet(rider_id: string): Promise<WalletDocument> {
    let wallet = await this.walletModel.findOne({ rider_id }).exec();

    if (!wallet) {
      wallet = new this.walletModel({ 
        rider_id, balance: 0,
        free_rides_used: 0, 
        total_earnings_today: 0,
        total_earnings: 0,
      });
      await wallet.save();
    }

    // Check if it's a new day
  const today = new Date();
  const lastUpdatedDate = new Date(wallet.last_updated);

  if (today.toDateString() !== lastUpdatedDate.toDateString()) {
    // Add today's earnings to total earnings, then reset today's earnings
    wallet.total_earnings += wallet.total_earnings_today;
    wallet.total_earnings_today = 0;
    wallet.last_updated = today;
    await wallet.save();
  }
    
    return wallet;
  }

  async getTransactionHistory(wallet: WalletDocument, page: number, limit: number) {
    const parsedPage = Math.max(1, page); // Ensure page is at least 1
    const parsedLimit = Math.max(1, Math.min(100, limit)); // Ensure limit is between 1 and 100
  
    const startIndex = (parsedPage - 1) * parsedLimit;
    const endIndex = startIndex + parsedLimit;
  
    const totalTransactions = wallet.transaction_history.length;
    const paginatedTransactions = wallet.transaction_history.slice(startIndex, endIndex);
  
    return {
      totalTransactions,
      page: parsedPage,
      limit: parsedLimit,
      totalPages: Math.ceil(totalTransactions / parsedLimit),
      transactions: paginatedTransactions,
    };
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
        wallet.total_earnings += amount;  // add todays earning to total earnings
      }
    }
    // Add transaction history
    wallet.transaction_history.push({ amount, payment_id, type, status, reason, timestamp: new Date() });

     // Update last updated time
    wallet.last_updated = new Date();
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
  async getTotalEarnings(rider_id: string): Promise<{ totalEarningsToday: number; totalEarnings: number; balance: number }> {
    const wallet = await this.getWallet(rider_id);
    return {
      totalEarningsToday: wallet.total_earnings_today,
      totalEarnings: wallet.total_earnings,
      balance: wallet.balance,
    };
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
  