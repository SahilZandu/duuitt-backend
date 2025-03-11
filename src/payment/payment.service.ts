import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Razorpay from 'razorpay';
import { Payment, PaymentDocument } from './schemas/payment.schema';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import crypto from 'crypto';
import { Response } from 'express';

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
  // async createOrder(createPaymentDto: CreatePaymentDto) {
  //   const { user_id, amount, currency, status } = createPaymentDto;
  //   const options = {
  //     amount: Number(amount * 100), //Covert to paise
  //     currency,
  //     receipt: `order_${user_id}_${Date.now()}`,
  //   };
  //   try {
  //     const order = await this.razorpay.orders.create(options);
  //     const payment = new this.paymentModel({
  //       user_id,
  //       order_id: order.id,
  //       razorpayPayment_id: '',
  //       amount: order.amount,
  //       currency: order.currency,
  //       status: status || 'pending',
  //       receipt: order.receipt,
  //     });
  //     await payment.save();
  //     return { order_id: order.id, amount, currency };
  //   } catch (error) {
  //     throw new BadRequestException('Error in creating order');
  //   }
  // }

  async createOrder(createPaymentDto: CreatePaymentDto) {
    const { amount, currency } = createPaymentDto;

    if (!amount || !currency) {
      throw new BadRequestException(
        'Missing required fields: user_id, amount, currency',
      );
    }

    const options = {
      amount: Number(amount) * 100, // Convert to paise
      currency,
      receipt: `order_${Date.now()}`,
    };

    try {
      const order = await this.razorpay.orders.create(options);
      console.log(' order ', order);
      // Save order details in MongoDB
      const payment = new this.paymentModel({
        order_id: order.id,
        razorpay_payment_id: '', // Will be updated after payment is successful
        amount, // Already in paise
        currency,
        receipt: order.receipt,
      });

      await payment.save();

      return {
        order_id: order.id,
        amount,
        currency,
        receipt: order.receipt,
        status: 'pending',
      };
    } catch (error) {
      console.error('Error creating Razorpay order:', error);
      throw new BadRequestException('Error in creating order');
    }
  }

  async verifyPayment(
    verifyPaymentDto: VerifyPaymentDto,
    res: Response,
  ): Promise<any> {
    const { order_id, razorpay_payment_id, razorpay_signature } =
      verifyPaymentDto;
    const body = `${order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');
    const isAuthentic = expectedSignature === razorpay_signature;
    if (isAuthentic) {
      //save to database
      res.redirect('/payment-failed');
    }
    const payment = await this.paymentModel.findOne({ order_id });
    if (!payment) {
      throw new BadRequestException('Payment Recored not found');
    }
    payment.razorpay_payment_id = razorpay_payment_id;
    payment.status = 'completed';
    await payment.save();
    return { message: 'Payment Verified Successfully', payment };
  }

  async getPaymentByUser(user_id: any) {
    return await this.paymentModel
      .find({ user_id })
      .sort({ createdAt: -1 })
      .exec();
  }
  // async getRazorpayKey(res: Response) {
  //   return res.json({ key: process.env.RAZORPAY_KEY_ID });
  // }
}
