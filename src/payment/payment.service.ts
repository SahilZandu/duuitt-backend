import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Razorpay from 'razorpay';
import { Payment, PaymentDocument } from './schemas/payment.schema';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
@Injectable()
export class PaymentService {
  private readonly razorpay: Razorpay;
  constructor(
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
  ) {
    this.razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  async createOrder(createPaymentDto: CreatePaymentDto) {
    const { user_id, amount, currency } = createPaymentDto;
    const options = {
      amount: amount * 100, //Covert to paise
      currency,
      receipt: `order_${user_id}_${Date.now()}`,
    };
    try {
      const order = await this.razorpay.orders.create(options);
      const payment = new this.paymentModel({
        user_id,
        order_id: order.id,
        razorpayPayment_id: '',
        amount,
        currency,
        status: 'pending',
      });
      await payment.save();
      return { order_id: order.id, amount, currency };
    } catch (error) {
      throw new BadRequestException('Error in creating order');
    }
  }

  async verifyPayment(verifyPaymentDto: VerifyPaymentDto) {
    const { order_id, razorpayPayment_id } = verifyPaymentDto;
    const payment = await this.paymentModel.findOne({ order_id });
    if (!payment) {
      throw new BadRequestException('Payment Recored not found');
    }
    payment.razorpayPayment_id = razorpayPayment_id;
    payment.status = 'completed';
    await payment.save();
    return { message: 'Payment Verified Successfully', payment };
  }

  async getPaymentByUser(user_id: string) {
    return await this.paymentModel
      .find({ user_id })
      .sort({ createdAt: -1 })
      .exec();
  }
}
