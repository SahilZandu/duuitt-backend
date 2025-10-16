import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Order } from '../order/schema/order.schema';
import { FoodOrder } from '../food/food-order/entities/food-order.entity';
import Razorpay from 'razorpay';
import { Restaurant } from 'src/food/restaurant/entities/restaurant.entity';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  private readonly razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });

  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
    @InjectModel(FoodOrder.name)
    private readonly foodOrderModel: Model<FoodOrder>,
    @InjectModel(Restaurant.name)
    private readonly restaurantModel: Model<Restaurant>,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async autoCancelStaleOrders(): Promise<void> {
    const now = new Date();
    // Orders older than 4 hours
    const cutoff = new Date(now.getTime() - 4 * 60 * 60 * 1000);

    try {
      const orderResult = await this.orderModel.updateMany(
        {
          createdAt: { $lte: cutoff },
          status: { $nin: ['completed', 'cancelled', 'deleted'] },
        },
        {
          $set: {
            status: 'cancelled',
            updatedAt: now,
            order_cancel_by: 'cron_job',
          },
        },
      );

      // -------------------
      // Cancel FoodOrders
      // -------------------
      // Cancel FoodOrders and process refunds
      const staleFoodOrders = await this.foodOrderModel.find({
        createdAt: { $lte: cutoff },
        status: { $nin: ['completed', 'cancelled'] },
      });

      for (const order of staleFoodOrders) {
        // Cancel the order
        order.status = 'cancelled';
        order.updatedAt = now;
        order.reason_of_cancellation = 'Auto-cancelled after 24 hours';
        order.order_cancel_by = 'cron_job';
        order.status_timing = { ...order.status_timing, cancelled: now };

        // Refund logic
        const refundAmountPaise = Math.floor(order.org_pay_amt * 100);
        const refundTotalAmount = Math.floor(order.total_amount * 100);

        try {
          const refund = await this.razorpay.payments.refund(
            order.transaction_id,
            {
              amount: refundTotalAmount,
              speed: 'normal',
            },
          );

          order.refund_amt = order.total_amount;
          order.refund_status = 'initiated';
          order.status_timing = {
            ...order.status_timing,
            refund_initiated: now,
          };
          order.razorpay_refund_id = refund.id;

          // Update Restaurant payment logs
          const refundLog = {
            order_id: order._id,
            refund_amt: order.total_amount,
            refunded_at: now,
            razorpay_refund_id: refund.id,
          };

          await this.restaurantModel.updateOne(
            { _id: order.restaurant_id },
            {
              $push: { payment_logs: refundLog },
              $inc: { total_org_amt: -order.total_amount },
            },
          );
        } catch (refundError) {
          console.error('❌ Razorpay refund failed:', refundError);
        }

        await order.save();
      }
    } catch (error) {
      console.error('Error in auto-cancelling stale orders:', error);
    }
  }
}
