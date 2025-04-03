import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Wallet, WalletDocument } from './entities/wallet.schema';
import { UpdateWalletDto } from './dto/wallet.dto';
import { PaymentService } from 'src/payment/payment.service';
import { CreatePaymentDto } from 'src/payment/dto/create-payment.dto';
import { Payment, PaymentDocument } from 'src/payment/schemas/payment.schema';
import { PaymentOrder, PaymentOrderDocument } from 'src/payment/schemas/order.schema';

@Injectable()
export class WalletService {
  private readonly MAX_FREE_RIDES = 3;
  private readonly MIN_BALANCE_REQUIRED = 50;

  constructor(
    @InjectModel(Wallet.name)
    private readonly walletModel: Model<WalletDocument>,
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
    @InjectModel(PaymentOrder.name) private paymentOrderModel: Model<PaymentOrderDocument>,
    private readonly paymentService: PaymentService,
  ) {} // Schedule the reset when service starts

  // get wallet details (if not find create a new cart)
  // async getWallet(user_details:any ,rider_id: string): Promise<WalletDocument> {
  //   console.log("User_Details",user_details);
  //   let wallet = await this.walletModel.findOne({ rider_id }).exec();

  //   if (!wallet) {
  //     wallet = new this.walletModel({
  //       created_by:rider_id, balance: 0,
  //       free_rides_used: 0,
  //       total_earnings_today: 0,
  //       total_earnings: 0,
  //     });
  //     await wallet.save();
  //   }

  //   // Check if it's a new day
  // const today = new Date();
  // const lastUpdatedDate = new Date(wallet.last_updated);

  // if (today.toDateString() !== lastUpdatedDate.toDateString()) {
  //   // Add today's earnings to total earnings, then reset today's earnings
  //   wallet.total_earnings += wallet.total_earnings_today;
  //   wallet.total_earnings_today = 0;
  //   wallet.last_updated = today;
  //   await wallet.save();
  // }

  //   return wallet;
  // }

  async getWallet(
    user_details: any,
    created_by: string,
  ): Promise<WalletDocument> {
    console.log('User_Details', user_details);

    let wallet = await this.walletModel
      .findOne({ created_by, user_type: user_details.user_type })
      .exec();

    if (!wallet) {
      // Create wallet based on user type
      const walletData: Partial<Wallet> = {
        created_by,
        user_type: user_details.user_type,
        balance: 0,
      };

      if (user_details.user_type === 'rider') {
        walletData.free_rides_used = 0;
        walletData.total_earnings_today = 0;
        walletData.total_earnings = 0;
      }
      console.log('type:', user_details.user_type);

      if (user_details.user_type === 'customer') {
        walletData.deposits = 0;
        walletData.duuitt_credits = 0;
      }

      wallet = new this.walletModel(walletData);
      await wallet.save();
    }

    // Only reset earnings for riders at the start of a new day
    if (user_details.user_type === 'rider') {
      const today = new Date();
      const lastUpdatedDate = new Date(wallet.last_updated);

      if (today.toDateString() !== lastUpdatedDate.toDateString()) {
        wallet.total_earnings += wallet.total_earnings_today;
        wallet.total_earnings_today = 0;
        wallet.last_updated = today;
        await wallet.save();
      }
    }

    return wallet;
  }

  // async getTransactionHistory(wallet: WalletDocument, page: number, limit: number) {
  //   const parsedPage = Math.max(1, page); // Ensure page is at least 1
  //   const parsedLimit = Math.max(1, Math.min(100, limit)); // Ensure limit is between 1 and 100

  //   const startIndex = (parsedPage - 1) * parsedLimit;
  //   const endIndex = startIndex + parsedLimit;

  //   const totalTransactions = wallet.transaction_history.length;
  //   const paginatedTransactions = wallet.transaction_history.slice(startIndex, endIndex);

  //   return {
  //     totalTransactions,
  //     page: parsedPage,
  //     limit: parsedLimit,
  //     totalPages: Math.ceil(totalTransactions / parsedLimit),
  //     transactions: paginatedTransactions,
  //   };
  // }

  //update balance according to the business logic
  // async updateBalance(dto: UpdateWalletDto, user_details): Promise<WalletDocument> {
  //   const { created_by, amount, type, status, reason, payment_id } = dto;
  //   const wallet = await this.getWallet(user_details , created_by);

  //   if (type === 'debit') {
  //     if (wallet.free_rides_used < this.MAX_FREE_RIDES) {
  //       wallet.free_rides_used++;
  //     } else if (wallet.balance - amount < -this.MIN_BALANCE_REQUIRED) {
  //       throw new BadRequestException(
  //         `Insufficient balance. Maintain at least ₹${this.MIN_BALANCE_REQUIRED} to accept more rides.`,
  //       );
  //     } else {
  //       wallet.balance -= amount;
  //     }
  //   }

  //   if (type === 'credit') {
  //     wallet.balance += amount;
  //     if (status === 'completeride') {
  //       wallet.total_earnings_today += amount;
  //       wallet.total_earnings += amount;  // add todays earning to total earnings
  //     }
  //   }
  //   // Add transaction history
  //   wallet.transaction_history.push({ amount, payment_id, type, status, reason, timestamp: new Date() });

  //    // Update last updated time
  //   wallet.last_updated = new Date();
  //   await wallet.save();

  //   return wallet;
  // }

  //old code
  // async getTransactionHistory(
  //   wallet: WalletDocument,
  //   page: number,
  //   limit: number,
  //   range: 'day' | 'week' | 'month' | 'all' = 'all'
  // ) {
  //   const parsedLimit = Math.max(1, Math.min(100, limit)); // Ensure limit is between 1 and 100

  //   // Get the start date based on range
  //   let startDate: Date | null = null;
  //   const now = new Date();

  //   if (range === 'day') {
  //     startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  //   } else if (range === 'week') {
  //     const dayOfWeek = now.getDay(); // 0 (Sunday) to 6 (Saturday)
  //     startDate = new Date(now);
  //     startDate.setDate(now.getDate() - dayOfWeek); // Move to the start of the week (Sunday)
  //     startDate.setHours(0, 0, 0, 0);
  //   } else if (range === 'month') {
  //     startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
  //   }

  //   // Filter transactions based on the date range
  //   let filteredTransactions = wallet.transaction_history;
  //   if (startDate) {
  //     filteredTransactions = filteredTransactions.filter(transaction =>
  //       new Date(transaction.timestamp) >= startDate
  //     );
  //   }

  //   const totalTransactions = filteredTransactions.length;
  //   const paginatedTransactions = filteredTransactions.slice(0, parsedLimit);

  //   // Calculate total balance (credit - debit)
  //   const creditBalance = filteredTransactions
  //     .filter(txn => txn.type === 'credit')
  //     .reduce((sum, txn) => sum + txn.amount, 0);

  //   const debitBalance = filteredTransactions
  //     .filter(txn => txn.type === 'debit')
  //     .reduce((sum, txn) => sum + txn.amount, 0);

  //   return {
  //     totalTransactions,
  //     limit: parsedLimit,
  //     totalPages: Math.ceil(totalTransactions / parsedLimit),
  //     transactions: paginatedTransactions,
  //     // balance: {
  //     //   credit: creditBalance,
  //     //   debit: debitBalance,
  //     //   netBalance: creditBalance - debitBalance,
  //     // },
  //   };
  // }

  //new code
  async getTransactionHistory(
    user_details: any,
    wallet: WalletDocument,
    page: number,
    limit: number,
    range: 'day' | 'week' | 'month' | 'all' = 'all',
    status?: 'deposits' | 'duuitt_credits' | 'all',
  ) {
    const parsedLimit = Math.max(1, Math.min(100, limit)); // Ensure limit is between 1 and 100
    let startDate: Date | null = null;
    const now = new Date();

    // Set date range filter
    if (range === 'day') {
      startDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0,
        0,
        0,
      );
    } else if (range === 'week') {
      const dayOfWeek = now.getDay(); // 0 (Sunday) to 6 (Saturday)
      startDate = new Date(now);
      startDate.setDate(now.getDate() - dayOfWeek);
      startDate.setHours(0, 0, 0, 0);
    } else if (range === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
    }

    // Filter transactions based on date range
    let filteredTransactions = wallet.transaction_history;
    if (startDate) {
      filteredTransactions = filteredTransactions.filter(
        (transaction) => new Date(transaction.timestamp) >= startDate,
      );
    }

    // Different handling for customers and riders
    if (user_details.user_type === 'customer') {
      // Apply status-based filtering
      // console.log("woking on Customer : ", user_details.user_type);
      if (status && status !== 'all') {
        filteredTransactions = filteredTransactions.filter(
          (transaction) => transaction.status === status,
        );
      } else {
        filteredTransactions = filteredTransactions.filter(
          (transaction) =>
            transaction.status === 'deposits' ||
            transaction.status === 'duuitt_credits',
        );
      }

      // Fetch total deposits and duuitt_credits from the wallet
      const total_Duuit_Credits = wallet.duuitt_credits || 0;
      const total_deposits = wallet.deposits || 0;

      // Pagination logic
      const totalTransactions = filteredTransactions.length;
      const paginatedTransactions = filteredTransactions.slice(0, parsedLimit);

      // Format response
      const formattedTransactions = paginatedTransactions.map((txn) => ({
        amount: txn.amount,
        payment_id: txn.payment_id,
        date: txn.timestamp,
        status: txn.status,
      }));

      return {
        totalTransactions,
        limit: parsedLimit,
        totalPages: Math.ceil(totalTransactions / parsedLimit),
        total_Duuit_Credits,
        total_deposits,
        transactions: formattedTransactions.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        ), // Sort by createdAt in descending order
      };
    } else if (user_details.user_type === 'rider') {
      // Riders only filter by range (no status filtering)
      const totalTransactions = filteredTransactions.length;
      const paginatedTransactions = filteredTransactions.slice(0, parsedLimit);

      // Format response
      const formattedTransactions = paginatedTransactions.map((txn) => ({
        amount: txn.amount,
        payment_id: txn.payment_id,
        user_type: 'rider',
        type: 'credit',
        status: txn.status,
        reason: txn.reason,
        timestamp: txn.timestamp,
      }));

      return {
        totalTransactions,
        limit: parsedLimit,
        totalPages: Math.ceil(totalTransactions / parsedLimit),
        transactions: formattedTransactions.sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        ), // Sort by createdAt in descending order
      };
    }

    return { totalTransactions: 0, transactions: [] }; // Default empty response
  }

  //old code
  // async updateBalance(
  //   dto: UpdateWalletDto,
  //   user_details: any,
  // ): Promise<WalletDocument> {
  //   const {
  //     created_by,
  //     amount,
  //     type,
  //     status,
  //     reason,
  //     payment_id,
  //     currency = 'INR',
  //   } = dto;
  //   const wallet = await this.getWallet(user_details, created_by);
  //   let order = null;

  //   if (user_details.user_type === 'rider') {
  //     if (type === 'debit') {
  //       if (wallet.free_rides_used < this.MAX_FREE_RIDES) {
  //         wallet.free_rides_used++;
  //       } else if (wallet.balance - amount < -this.MIN_BALANCE_REQUIRED) {
  //         throw new BadRequestException(
  //           `Insufficient balance. Maintain at least ₹${this.MIN_BALANCE_REQUIRED} to accept more rides.`,
  //         );
  //       } else {
  //         wallet.balance -= amount;
  //       }
  //     }

  //     if (type === 'credit') {
  //       const order = await this.paymentService.createOrder({
  //         amount,
  //         currency,
  //         status: true,
  //       });
  //       console.log("Order :",order);
  //       if(order.status === "paid")
  //       wallet.balance += amount;
  //       if (status === 'completeride') {
  //         wallet.total_earnings_today += amount;
  //         wallet.total_earnings += amount;
  //       }
  //     }

  //     // Transaction history for rider
  //     wallet.transaction_history.push({
  //       amount,
  //       payment_id,
  //       user_type: user_details.user_type,
  //       type,
  //       status,
  //       reason,
  //       timestamp: new Date(),
  //     });
  //     console.log("wallet.transaction_history : ",wallet.transaction_history);
  //   } else if (user_details.user_type === 'customer') {
  //     if (type === 'debit') {
  //       if (wallet.balance - amount < 0) {
  //         throw new BadRequestException(`Insufficient balance.`);
  //       }
  //       wallet.balance -= amount;
  //     }

  //     if (type === 'credit') {
  //       if (status === 'deposits') {
  //         wallet.deposits += amount;
  //       } else if (status === 'duuitt_credits') {
  //         wallet.duuitt_credits += amount;
  //       } else if (status === 'recharge') {
  //         wallet.balance += amount; // Directly add to balance if recharge
  //       }

  //       // Update balance based on deposits and duuitt_credits (except for recharge)
  //       if (status !== 'recharge') {
  //         wallet.balance = wallet.deposits + wallet.duuitt_credits;
  //       }
  //     }

  //     // Transaction history for customer
  //     wallet.transaction_history.push({
  //       amount,
  //       payment_id:'',
  //       user_type: user_details.user_type,
  //       type,
  //       status,
  //       reason,
  //       timestamp: new Date(),
  //     });
  //   }

  //   // Update last updated time
  //   wallet.last_updated = new Date();
  //   await wallet.save();

  //   return wallet;
  // }

  //logic for can Accept ride
  
  //new code
  async updateBalance(
    dto: UpdateWalletDto,
    user_details: any,
  ): Promise<WalletDocument> {
    const {
      created_by,
      amount,
      type,
      status,
      reason,
      payment_id,
      currency = 'INR',
    } = dto;
    const wallet = await this.getWallet(user_details, created_by);
    let order = null;
  
    if (user_details.user_type === 'rider') {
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
  
        // Push transaction history for debit transactions immediately
        wallet.transaction_history.push({
          amount,
          payment_id,
          user_type: user_details.user_type,
          type,
          status,
          reason,
          timestamp: new Date(),
        });
      }
  
      if (type === 'credit') {
        order = await this.paymentService.createOrder({
          amount,
          currency,
          status: true,
        });
        console.log("Order:", order);

        const checkPaymentOrderStatus = await this.paymentOrderModel.findOne({ order_id: order.id });
        console.log("checkPaymentOrderStatus",checkPaymentOrderStatus)

        // Allow update a wallet only if payment is completed
        if (!checkPaymentOrderStatus || checkPaymentOrderStatus.status !== 'completed') {
          throw new BadRequestException('Payment not completed. Rider Cannot Recharge Wallet.');
        }
  
        if (checkPaymentOrderStatus.status === "completed") {
          wallet.balance += amount;
          if (status === 'completeride') {
            wallet.total_earnings_today += amount;
            wallet.total_earnings += amount;
          }
  
          // Push transaction history only when order is paid
          wallet.transaction_history.push({
            amount,
            payment_id: checkPaymentOrderStatus.razorpay_payment_id,
            user_type: user_details.user_type,
            type,
            status,
            reason,
            timestamp: new Date(),
          });
        }
      }
    } else if (user_details.user_type === 'customer') {
      if (type === 'debit') {
        if (wallet.balance - amount < 0) {
          throw new BadRequestException(`Insufficient balance.`);
        }
        wallet.balance -= amount;
  
        // Push transaction history for debit transactions immediately
        wallet.transaction_history.push({
          amount,
          payment_id: '',
          user_type: user_details.user_type,
          type,
          status,
          reason,
          timestamp: new Date(),
        });
      }
  
      if (type === 'credit') {
        order = await this.paymentService.createOrder({
          amount,
          currency,
          status: true,
        });
        console.log("Order:", order);

        const checkPaymentOrderStatus = await this.paymentOrderModel.findOne({ order_id: order.id });
        console.log("checkPaymentOrderStatus",checkPaymentOrderStatus)

         // Allow update a wallet only if payment is completed
        if (!checkPaymentOrderStatus || checkPaymentOrderStatus.status !== 'completed') {
          throw new BadRequestException('Payment not completed. Customer Cannot Recharge Wallet.');
        }
  
        if (checkPaymentOrderStatus.status === "completed") {
          if (status === 'deposits') {
            wallet.deposits += amount;
          } else if (status === 'duuitt_credits') {
            wallet.duuitt_credits += amount;
          } else if (status === 'recharge') {
            wallet.balance += amount; // Directly add to balance if recharge
          }
  
          // Update balance based on deposits and duuitt_credits (except for recharge)
          if (status !== 'recharge') {
            wallet.balance = wallet.deposits + wallet.duuitt_credits;
          }
  
          // Push transaction history only when order is paid
          wallet.transaction_history.push({
            amount,
            payment_id: checkPaymentOrderStatus.razorpay_payment_id,
            user_type: user_details.user_type,
            type,
            status,
            reason,
            timestamp: new Date(),
          });
        }
      }
    }
  
    // Update last updated time
    wallet.last_updated = new Date();
    await wallet.save();
  
    return wallet;
  }
  
  
  async canAcceptRide(rider_id: string, user_details: any): Promise<boolean> {
    const wallet = await this.getWallet(user_details, rider_id);
    if (wallet.free_rides_used < this.MAX_FREE_RIDES) return true;
    return wallet.balance >= this.MIN_BALANCE_REQUIRED;
  }

  //get total earning based on the completed ride status
  async getTotalEarnings(
    rider_id: string,
    user_details: any,
  ): Promise<{
    totalEarningsToday: number;
    totalEarnings: number;
    balance: number;
  }> {
    const wallet = await this.getWallet(user_details, rider_id);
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
