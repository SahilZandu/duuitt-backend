import {
  BadRequestException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { Wallet, WalletDocument } from './entities/wallet.schema';
import { UpdateWalletDto } from './dto/wallet.dto';
import { PaymentService } from 'src/payment/payment.service';
import { CreatePaymentDto } from 'src/payment/dto/create-payment.dto';
import { Payment, PaymentDocument } from 'src/payment/schemas/payment.schema';
import {
  PaymentOrder,
  PaymentOrderDocument,
} from 'src/payment/schemas/order.schema';
import { ParcelService } from 'src/order/parcel.service';
import { RiderAcceptOrderDto } from 'src/order/dto/rider-accept-order.dto';
import { Order } from 'src/order/schema/order.schema';

@Injectable()
export class WalletService {
  private readonly MAX_FREE_RIDES = 3;
  private readonly MIN_BALANCE_REQUIRED = 50;

  constructor(
    @InjectModel(Wallet.name)
    private readonly walletModel: Model<WalletDocument>,
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
    @InjectModel(PaymentOrder.name)
    private paymentOrderModel: Model<PaymentOrderDocument>,
    private readonly paymentService: PaymentService,
    @Inject(forwardRef(() => ParcelService))
    private readonly parcelService: ParcelService,
    @InjectModel('Order') private readonly Order: Model<Order>,
  ) {} // Schedule the reset when service starts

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
        // walletData.total_earnings_today_without_fair = 0
        // walletData.total_earnings_without_fair = 0;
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
        // wallet.total_earnings_without_fair += wallet.total_earnings_today_without_fair;
        // wallet.total_earnings_today_without_fair = 0;
        wallet.last_updated = today;
        await wallet.save();
      }
    }

    return wallet;
  }

  //new code
  // async getTransactionHistory(
  //   user_details: any,
  //   wallet: WalletDocument,
  //   page: number,
  //   limit: number,
  //   range: 'day' | 'week' | 'month' | 'all' = 'all',
  //   status?: 'deposits' | 'duuitt_credits' | 'all',
  // ) {
  //   const parsedLimit = Math.max(1, Math.min(100, limit)); // Ensure limit is between 1 and 100
  //   let startDate: Date | null = null;
  //   const now = new Date();

  //   // Set date range filter
  //   if (range === 'day') {
  //     startDate = new Date(
  //       now.getFullYear(),
  //       now.getMonth(),
  //       now.getDate(),
  //       0,
  //       0,
  //       0,
  //     );
  //   } else if (range === 'week') {
  //     const dayOfWeek = now.getDay(); // 0 (Sunday) to 6 (Saturday)
  //     startDate = new Date(now);
  //     startDate.setDate(now.getDate() - dayOfWeek);
  //     startDate.setHours(0, 0, 0, 0);
  //   } else if (range === 'month') {
  //     startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
  //   }

  //   // Filter transactions based on date range
  //   let filteredTransactions = wallet.transaction_history;
  //   if (startDate) {
  //     filteredTransactions = filteredTransactions.filter(
  //       (transaction) => new Date(transaction.timestamp) >= startDate,
  //     );
  //   }

  //   // Different handling for customers and riders
  //   if (user_details.user_type === 'customer') {
  //     // Apply status-based filtering
  //     // console.log("woking on Customer : ", user_details.user_type);
  //     if (status && status !== 'all') {
  //       filteredTransactions = filteredTransactions.filter(
  //         (transaction) => transaction.status === status,
  //       );
  //     } else {
  //       filteredTransactions = filteredTransactions.filter(
  //         (transaction) =>
  //           transaction.status === 'deposits' ||
  //           transaction.status === 'duuitt_credits',
  //       );
  //     }

  //     // Fetch total deposits and duuitt_credits from the wallet
  //     const total_Duuit_Credits = wallet.duuitt_credits || 0;
  //     const total_deposits = wallet.deposits || 0;

  //     // Pagination logic
  //     const totalTransactions = filteredTransactions.length;
  //     const paginatedTransactions = filteredTransactions.slice(0, parsedLimit);

  //     // Format response
  //     const formattedTransactions = paginatedTransactions.map((txn) => ({
  //       amount: txn.amount,
  //       payment_id: txn.payment_id,
  //       date: txn.timestamp,
  //       status: txn.status,
  //     }));

  //     return {
  //       totalTransactions,
  //       limit: parsedLimit,
  //       totalPages: Math.ceil(totalTransactions / parsedLimit),
  //       total_Duuit_Credits,
  //       total_deposits,
  //       transactions: formattedTransactions.sort(
  //         (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  //       ), // Sort by createdAt in descending order
  //     };
  //   } else if (user_details.user_type === 'rider') {
  //     // Riders only filter by range (no status filtering)
  //     const totalTransactions = filteredTransactions.length;
  //     console.log(totalTransactions,' total totalTransactions zre')
  //     const paginatedTransactions = filteredTransactions.slice(0, parsedLimit);

  //     // Format response
  //     const formattedTransactions = paginatedTransactions.map((txn) => ({
  //       amount: txn.amount,
  //       payment_id: txn.payment_id,
  //       user_type: 'rider',
  //       type: 'credit',
  //       status: txn.status,
  //       reason: txn.reason,
  //       timestamp: txn.timestamp,
  //     }));

  //     return {
  //       totalTransactions,
  //       limit: parsedLimit,
  //       totalPages: Math.ceil(totalTransactions / parsedLimit),
  //       transactions: formattedTransactions.sort(
  //         (a, b) =>
  //           new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  //       ), // Sort by createdAt in descending order
  //     };
  //   }

  //   return { totalTransactions: 0, transactions: [] }; // Default empty response
  // }
  async getTransactionHistory(
    user_details: any,
    wallet: WalletDocument,
    page: number,
    limit: number,
    range: 'day' | 'week' | 'month' | 'all' = 'all',
    status?: 'deposits' | 'duuitt_credits' | 'all',
  ) {
    const parsedLimit = Math.max(1, Math.min(100, limit));
    let startDate: Date | null = null;
    const now = new Date();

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
      const dayOfWeek = now.getDay();
      startDate = new Date(now);
      startDate.setDate(now.getDate() - dayOfWeek);
      startDate.setHours(0, 0, 0, 0);
    } else if (range === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
    }

    let filteredTransactions = wallet.transaction_history;
    if (startDate) {
      filteredTransactions = filteredTransactions.filter(
        (transaction) => new Date(transaction.timestamp) >= startDate,
      );
    }

    // COMMON: sort in descending order
    const sortedTransactions = filteredTransactions.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    const start = (page - 1) * parsedLimit;
    const end = start + parsedLimit;
    const paginatedTransactions = sortedTransactions.slice(start, end);

    if (user_details.user_type === 'customer') {
      // Filter by status
      let customerFiltered = paginatedTransactions;
      if (status && status !== 'all') {
        customerFiltered = customerFiltered.filter(
          (txn) => txn.status === status,
        );
      } else {
        customerFiltered = customerFiltered.filter(
          (txn) => txn.status === 'deposits' || txn.status === 'duuitt_credits',
        );
      }

      const total_Duuit_Credits = wallet.duuitt_credits || 0;
      const total_deposits = wallet.deposits || 0;

      const formattedTransactions = customerFiltered.map((txn) => ({
        amount: txn.amount,
        payment_id: txn.payment_id,
        date: txn.timestamp,
        status: txn.status,
      }));

      return {
        totalTransactions: customerFiltered.length,
        limit: parsedLimit,
        totalPages: Math.ceil(customerFiltered.length / parsedLimit),
        total_Duuit_Credits,
        total_deposits,
        transactions: formattedTransactions,
      };
    }

    if (user_details.user_type === 'rider') {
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
        totalTransactions: sortedTransactions.length,
        limit: parsedLimit,
        totalPages: Math.ceil(sortedTransactions.length / parsedLimit),
        transactions: formattedTransactions,
      };
    }

    return { totalTransactions: 0, transactions: [] };
  }

  //new code
  // async updateBalance(
  //   dto: UpdateWalletDto,
  //   user_details: any,
  // ): Promise<WalletDocument> {
  //   const { created_by, amount, type, status, reason, payment_id } = dto;

  //   const wallet = await this.getWallet(user_details, created_by);
  //   console.log(user_details, 'this is the user details');
  //   console.log(wallet, 'this is the wallet details');

  //   if (user_details.user_type === 'rider') {
  //     if (type === 'debit') {
  //       if (wallet.free_rides_used < this.MAX_FREE_RIDES) {
  //         wallet.free_rides_used++;
  //         wallet.balance -= amount;
  //       } else if (wallet.balance - amount < -this.MIN_BALANCE_REQUIRED) {
  //         throw new BadRequestException(
  //           `Insufficient balance. Maintain at least ₹${this.MIN_BALANCE_REQUIRED} to accept more rides.`,
  //         );
  //       } else {
  //         wallet.balance -= amount;
  //       }

  //       wallet.transaction_history.push({
  //         amount,
  //         payment_id: payment_id || '',
  //         user_type: user_details.user_type,
  //         type,
  //         status,
  //         reason,
  //         timestamp: new Date(),
  //       });
  //     }

  //     if (type === 'credit') {
  //       let checkPaymentStatus = null;

  //       if (user_details.payment_id?.trim()) {
  //         checkPaymentStatus = await this.paymentModel.findOne({
  //           razorpay_payment_id: user_details.payment_id.trim(),
  //         });
  //       }

  //       if (!checkPaymentStatus && payment_id?.trim()) {
  //         checkPaymentStatus = await this.paymentModel.findOne({
  //           razorpay_payment_id: payment_id.trim(),
  //         });
  //       }

  //       if (!checkPaymentStatus || checkPaymentStatus.status !== 'completed') {
  //         throw new BadRequestException(
  //           'Payment not completed. Rider cannot purchase Wallet.',
  //         );
  //       }

  //       if (status === 'recharge') {
  //         wallet.balance += amount;
  //       } else {
  //         wallet.total_earnings_today += amount;
  //         wallet.total_earnings += amount;
  //       }

  //       wallet.transaction_history.push({
  //         amount,
  //         payment_id,
  //         user_type: user_details.user_type,
  //         type,
  //         status,
  //         reason,
  //         timestamp: new Date(),
  //       });
  //     }
  //   }

  //   else if (user_details.user_type === 'customer') {
  //     if (type === 'debit') {
  //       if (wallet.balance - amount < 0) {
  //         throw new BadRequestException(`Insufficient balance.`);
  //       }

  //       wallet.balance -= amount;

  //       wallet.transaction_history.push({
  //         amount,
  //         payment_id: '',
  //         user_type: user_details.user_type,
  //         type,
  //         status,
  //         reason,
  //         timestamp: new Date(),
  //       });
  //     }

  //     if (type === 'credit') {
  //       const checkPaymentStatus = await this.paymentModel.findOne({
  //         razorpay_payment_id: payment_id?.trim(),
  //       });

  //       console.log('checkPaymentStatus', checkPaymentStatus);

  //       if (!checkPaymentStatus || checkPaymentStatus.status !== 'completed') {
  //         throw new BadRequestException(
  //           'Payment not completed. Customer cannot purchase Wallet.',
  //         );
  //       }

  //       if (status === 'deposits') {
  //         wallet.deposits += amount;
  //       } else if (status === 'duuitt_credits') {
  //         wallet.duuitt_credits += amount;
  //       } else if (status === 'recharge') {
  //         wallet.balance += amount;
  //       }

  //       if (status !== 'recharge') {
  //         wallet.balance = wallet.deposits + wallet.duuitt_credits;
  //       }

  //       wallet.transaction_history.push({
  //         amount,
  //         payment_id,
  //         user_type: user_details.user_type,
  //         type,
  //         status,
  //         reason,
  //         timestamp: new Date(),
  //       });
  //     }
  //   }

  //   wallet.last_updated = new Date();
  //   await wallet.save();

  //   return wallet;
  // }

  //   Wallet Updated Code By Shivendra Start
  async updateBalance(
    dto: UpdateWalletDto,
    user_details: any,
  ): Promise<WalletDocument> {
    const { created_by, amount, type, status, reason, payment_id } = dto;

    // Fetch wallet for the user
    const wallet = await this.getWallet(user_details, created_by);
    console.log('User Details:', user_details);
    console.log('Wallet Fetched:', wallet);

    // Process wallet update for RIDER
    if (user_details.user_type === 'rider') {
      console.log('Processing wallet update for Rider');

      // Handle DEBIT
      if (type === 'debit') {
        console.log('Debit request for Rider:', { amount, reason });

        if (wallet.free_rides_used < this.MAX_FREE_RIDES) {
          wallet.free_rides_used++;
          wallet.balance -= amount;
          console.log('Free ride used, updated balance:', wallet.balance);
        } else if (wallet.balance - amount < -this.MIN_BALANCE_REQUIRED) {
          console.log('Insufficient balance for Rider');
          throw new BadRequestException(
            `Insufficient balance. Maintain at least ₹${this.MIN_BALANCE_REQUIRED} to accept more rides.`,
          );
        } else {
          wallet.balance -= amount;
          console.log('Debited normally, updated balance:', wallet.balance);
        }

        // Log the transaction
        wallet.transaction_history.push({
          amount,
          payment_id: payment_id || '',
          user_type: user_details.user_type,
          type,
          status,
          reason,
          timestamp: new Date(),
        });
      }

      // Handle CREDIT
      if (type === 'credit') {
        console.log('Credit request for Rider:', { amount, status });

        let checkPaymentStatus = null;

        // Try payment_id from user_details
        if (user_details.payment_id?.trim()) {
          checkPaymentStatus = await this.paymentModel.findOne({
            razorpay_payment_id: user_details.payment_id.trim(),
          });
        }

        // Fallback to dto payment_id
        if (!checkPaymentStatus && payment_id?.trim()) {
          checkPaymentStatus = await this.paymentModel.findOne({
            razorpay_payment_id: payment_id.trim(),
          });
        }

        console.log('Payment Status:', checkPaymentStatus);

        if (!checkPaymentStatus || checkPaymentStatus.status !== 'completed') {
          console.log('Payment not completed for Rider');
          throw new BadRequestException(
            'Payment not completed. Rider cannot purchase Wallet.',
          );
        }

        if (status === 'recharge') {
          wallet.balance += amount;
          console.log('Wallet recharged, new balance:', wallet.balance);
        } else {
          wallet.total_earnings_today += amount; // Increase today’s earnings
          wallet.total_earnings += amount;
          console.log('Earnings added, new totals:', {
            today: wallet.total_earnings_today,
            overall: wallet.total_earnings,
          });
        }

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

      // Credit Rider Earning
      if (type === 'credit-earning') {
        console.log('Credit-earning request for Rider:', { amount, status });

        let checkPaymentStatus = null;

        // Try payment_id from user_details
        if (user_details.payment_id?.trim()) {
          checkPaymentStatus = await this.paymentModel.findOne({
            razorpay_payment_id: user_details.payment_id.trim(),
          });
        }

        // Fallback to dto payment_id
        if (!checkPaymentStatus && payment_id?.trim()) {
          checkPaymentStatus = await this.paymentModel.findOne({
            razorpay_payment_id: payment_id.trim(),
          });
        }

        console.log('Payment Status:', checkPaymentStatus);

        if (!checkPaymentStatus || checkPaymentStatus.status !== 'completed') {
          console.log('Payment not completed for Rider');
          throw new BadRequestException(
            'Payment not completed. Rider cannot earn Wallet.',
          );
        }

        wallet.total_earnings_today += amount; // Increase today's earnings for credit-earning
        wallet.total_earnings += amount;
        console.log('Earnings added to rider account, new totals:', {
          today: wallet.total_earnings_today,
          overall: wallet.total_earnings,
        });

        // Log to earning_transaction_history for credit-earning type
        wallet.earning_transaction_history.push({
          amount,
          payment_id: payment_id || '',
          user_type: user_details.user_type, // Add user_type
          type: 'credit-earning', // Ensure this is logged as 'credit-earning'
          status: status || 'pending', // Set a default status if necessary
          reason,
          created_at: new Date(), // Set created_at to current date
        });

        console.log(
          'Credit-earning transaction recorded in earning_transaction_history',
        );
      }
    }

    // Process wallet update for CUSTOMER
    else if (user_details.user_type === 'customer') {
      console.log('Processing wallet update for Customer');

      // Handle DEBIT
      if (type === 'debit') {
        console.log('Debit request for Customer:', { amount });

        if (wallet.balance - amount < 0) {
          console.log('Insufficient balance for Customer');
          throw new BadRequestException('Insufficient balance.');
        }

        wallet.balance -= amount;
        console.log('Debited, new balance:', wallet.balance);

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

      // Handle CREDIT
      if (type === 'credit') {
        console.log('Credit request for Customer:', { amount, status });

        const checkPaymentStatus = await this.paymentModel.findOne({
          razorpay_payment_id: payment_id?.trim(),
        });

        console.log('Payment Status:', checkPaymentStatus);

        if (!checkPaymentStatus || checkPaymentStatus.status !== 'completed') {
          console.log('Payment not completed for Customer');
          throw new BadRequestException(
            'Payment not completed. Customer cannot purchase Wallet.',
          );
        }

        if (status === 'deposits') {
          wallet.deposits += amount;
          console.log('Deposits added:', wallet.deposits);
        } else if (status === 'duuitt_credits') {
          wallet.duuitt_credits += amount;
          console.log('Duuitt credits added:', wallet.duuitt_credits);
        } else if (status === 'recharge') {
          wallet.balance += amount;
          console.log('Wallet recharged, new balance:', wallet.balance);
        }

        if (status !== 'recharge') {
          wallet.balance = wallet.deposits + wallet.duuitt_credits;
          console.log('Updated balance from credits:', wallet.balance);
        }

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
    }

    // Final wallet save
    wallet.last_updated = new Date();
    await wallet.save();
    console.log('Wallet successfully updated:', wallet);

    return wallet;
  }

  /// Wallet Updated Code By Shivendra End

  async canAcceptRide(rider_id: string, user_details: any): Promise<boolean> {
    const wallet = await this.getWallet(user_details, rider_id);
    const riderObjectId = new mongoose.Types.ObjectId(rider_id);

    // Count the completed and rejected orders
    const totalOrders = await this.Order.countDocuments({
      rider_id: riderObjectId,
      status: { $in: ['completed', 'rejected'] },
    });
    console.log(`📦 Total Orders: ${totalOrders}`);
    console.log(`📦 wallet data: ${wallet}`);

    // Logic to update free_rides_used based on order count
    let newFreeRidesUsed = wallet.free_rides_used;

    if (totalOrders < 3) {
      // If total orders are less than 3, increment free_rides_used based on orders
      newFreeRidesUsed = totalOrders;
      console.log(
        `📝 Updated free_rides_used to ${newFreeRidesUsed} for rider ${rider_id}`,
      );
    } else {
      // If total orders are 3 or more, cap free_rides_used to 3
      newFreeRidesUsed = 3;
      console.log(`📝 Set free_rides_used to 3 for rider ${rider_id}`);
    }

    // Ensure free_rides_used does not exceed 3
    if (newFreeRidesUsed !== wallet.free_rides_used) {
      // Update the wallet only if free_rides_used has changed
      await this.walletModel.findOneAndUpdate(
        { created_by: rider_id },
        { $set: { free_rides_used: newFreeRidesUsed } },
        { new: true },
      );
      // Update the local wallet object to reflect the change
      wallet.free_rides_used = newFreeRidesUsed;
    }

    // If total orders is less than 3, allow the ride
    if (totalOrders < 3) {
      console.log(`✅ Rider has only ${totalOrders} orders – ride allowed`);
      return true;
    }

    // If orders are 3 or more, check wallet balance
    const balance = Number(wallet.balance);
    const minBalance = Number(this.MIN_BALANCE_REQUIRED);

    console.log(`💰 Wallet Balance: ${balance}`);

    // Balance check - only allow if balance is sufficient
    const isAllowed = balance >= minBalance;
    console.log(
      isAllowed
        ? `✅ Wallet balance ${balance} is sufficient`
        : `❌ Wallet balance ${balance} is insufficient (Min required: ${minBalance})`,
    );

    return isAllowed;
  }

  // async canAcceptRide(rider_id: string, user_details: any): Promise<boolean> {
  //   const riderObjectId = new mongoose.Types.ObjectId(rider_id);
  //   // Get total orders except 'pending' for this rider
  //   const totalOrders = await this.Order.countDocuments({
  //   rider_id: riderObjectId,
  //   status: { $in: ['completed', 'rejected'] },
  //   });
  //   console.log(
  //   `📦 Rider has ${totalOrders} orders with status 'completed' or 'rejected'`,
  //   );
  //   // ✅ If fewer than 3 orders, allow without wallet check
  //   if (totalOrders < 3) {
  //   console.log(
  //   `✅ Rider has only ${totalOrders} total orders – ride allowed without wallet check`,
  //   );
  //   return true;
  //   }
  //   // 🔒 Check wallet after 3+ orders
  //   const wallet = await this.getWallet(user_details, rider_id);
  //   if (wallet.free_rides_used < this.MAX_FREE_RIDES) {
  //   console.log(
  //   `🎁 Rider has used ${wallet.free_rides_used} free rides – ride allowed`,
  //   );
  //   return true;
  //   }
  //   const isAllowed = wallet.balance >= this.MIN_BALANCE_REQUIRED;
  //   console.log(
  //   isAllowed
  //   ? `✅ Wallet balance ${wallet.balance} is sufficient`
  //   : `❌ Wallet balance ${wallet.balance} is insufficient (Minimum required: ${this.MIN_BALANCE_REQUIRED})`,
  //   );
  //   return isAllowed;
  //   }

  //get total earning based on the completed ride status
  // async getTotalEarnings(
  //   rider_id: string,
  //   user_details: any,
  // ): Promise<{
  //   totalEarningsToday: number;
  //   totalEarnings: number;
  //   // totalEarningsWithoutFair: number;
  //   // totalEarningsTodayWithoutFair: number;
  //   balance: number;
  // }> {
  //   const wallet = await this.getWallet(user_details, rider_id);
  //   return {
  //     totalEarningsToday: wallet.total_earnings_today,
  //     totalEarnings: wallet.total_earnings,
  //     // totalEarningsWithoutFair: wallet.total_earnings_without_fair,
  //     // totalEarningsTodayWithoutFair: wallet.total_earnings_today_without_fair,
  //     balance: wallet.balance,
  //   };
  // }
  async getTotalEarnings(
    rider_id: string,
    user_details: any,
  ): Promise<{
    totalEarningsToday: number;
    totalEarningsWeek: number;
    totalEarningsMonth: number;
    totalEarningsLastMonth: number;
    totalEarningsYear: number;
    totalEarnings: number;
    balance: number;
  }> {
    const wallet = await this.getWallet(user_details, rider_id);

    const now = new Date();

    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );

    const dayOfWeek = now.getDay();
    const startOfWeek = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1),
    );

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    // Previous Month
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      0,
      23,
      59,
      59,
      999,
    ); // Last day of prev month

    const creditTransactions = (
      wallet.earning_transaction_history || []
    ).filter((txn: any) => txn.type === 'credit-earning' && txn.created_at);

    const calculateFrom = (fromDate: Date) => {
      return creditTransactions
        .filter((txn: any) => new Date(txn.created_at) >= fromDate)
        .reduce((sum: number, txn: any) => sum + (txn.amount || 0), 0);
    };

    const calculateBetween = (fromDate: Date, toDate: Date) => {
      return creditTransactions
        .filter((txn: any) => {
          const txnDate = new Date(txn.created_at);
          return txnDate >= fromDate && txnDate <= toDate;
        })
        .reduce((sum: number, txn: any) => sum + (txn.amount || 0), 0);
    };

    const totalEarningsToday = calculateFrom(startOfToday);
    const totalEarningsWeek = calculateFrom(startOfWeek);
    const totalEarningsMonth = calculateFrom(startOfMonth);
    const totalEarningsLastMonth = calculateBetween(
      startOfLastMonth,
      endOfLastMonth,
    );
    const totalEarningsYear = calculateFrom(startOfYear);

    const totalEarnings = creditTransactions.reduce(
      (sum: number, txn: any) => sum + (txn.amount || 0),
      0,
    );

    return {
      totalEarningsToday,
      totalEarningsWeek,
      totalEarningsMonth,
      totalEarningsLastMonth,
      totalEarningsYear,
      totalEarnings,
      balance: wallet.balance || 0,
    };
  }

  //get total balance
  async getWalletByUser(userId: string): Promise<Wallet | null> {
    return this.walletModel.findOne({ created_by: userId });
  }

  //toggle wallet visibility
  async toggleWalletVisibility(
    userId: string,
    isWalletShow: boolean,
  ): Promise<Wallet | null> {
    return this.walletModel.findOneAndUpdate(
      { created_by: userId },
      { isWalletShow },
      { new: true },
    );
  }
}
