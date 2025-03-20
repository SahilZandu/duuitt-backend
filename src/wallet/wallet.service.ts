import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Wallet, WalletDocument } from './entities/wallet.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UpdateWalletDto } from './dto/wallet.dto';

@Injectable()
export class WalletService {
    constructor(
        @InjectModel(Wallet.name) private readonly walletModel: Model<WalletDocument>,
      ) {}
    
    // Get Wallet Details
  async getWallet(rider_id: string): Promise<Wallet> {
    const wallet = await this.walletModel.findOne({where: { rider_id }});
    if (!wallet) {
      const wallet = await this.walletModel.create({rider_id, balance:0})
      return wallet;
    }
    return wallet;
  }

  // // Create or Update Wallet
  // async createOrUpdateWallet(rider_id: string): Promise<Wallet> {
  //   let wallet = await this.walletModel.findOne({ rider_id });
  //   if (!wallet) {
  //     wallet = new this.walletModel({ rider_id, balance: 0 });
  //     await wallet.save();
  //   }
  //   return wallet;
  // }

  // Update Wallet Balance (Credit or Debit)
  async updateBalance(dto: UpdateWalletDto): Promise<Wallet> {
    const { rider_id, amount, type, reason } = dto;

    const wallet = await this.walletModel.findOne({ rider_id });
    if (!wallet) throw new NotFoundException('Wallet not found');

    if (type === 'debit' && wallet.balance < amount) {
      throw new BadRequestException('Insufficient balance');
    }

    // Update balance
    wallet.balance = type === 'credit' 
  ? Math.floor(wallet.balance + amount) 
  : Math.floor(wallet.balance - amount);

    // Add to transaction history
    wallet.transaction_history.push({
      amount,
      type,
      reason,
      timestamp: new Date(),
    });

    await wallet.save();
    return wallet;
  }

  // Check if Rider Can Accept Ride
  async canAcceptRide(rider_id: string): Promise<boolean> {
    const wallet = await this.getWallet(rider_id);
    return wallet.balance >= wallet.minimum_balance;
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
  