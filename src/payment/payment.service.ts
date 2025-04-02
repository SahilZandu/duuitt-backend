import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Razorpay from 'razorpay';
import { Payment, PaymentDocument } from './schemas/payment.schema';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import crypto from 'crypto';
import { Request } from 'express';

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
    const { amount, currency } = createPaymentDto;
    if (!amount || !currency) {
      throw new BadRequestException('Missing required fields: amount, currency');
    }

    const options = {
      amount: Number(amount) * 100, // Convert to paise
      currency,
      receipt: `order_${Date.now()}`,
    };

    try {
      const order = await this.razorpay.orders.create(options);
      console.log("Order:",order)
      const payment = new this.paymentModel({
        order_id: order.id,
        razorpay_payment_id: '',
        amount,
        currency,
        receipt: order.receipt,
        status: 'pending',
      });
      console.log("payment",payment)
      await payment.save();
      return order;
     
    } catch (error) {
      console.error('Error creating Razorpay order:', error);
      throw new BadRequestException('Error in creating order');
    }
  }

  async verifyPayment(verifyPaymentDto: VerifyPaymentDto) {
    const { order_id, razorpay_payment_id, razorpay_signature } = verifyPaymentDto;
    const body = `${order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');
    
    if (expectedSignature !== razorpay_signature) {
      throw new BadRequestException('Invalid payment signature');
    }

    const payment = await this.paymentModel.findOne({ order_id });
    if (!payment) {
      throw new BadRequestException('Payment record not found');
    }
    
    payment.razorpay_payment_id = razorpay_payment_id;
    payment.status = 'completed';
    await payment.save();
    return { message: 'Payment Verified Successfully', payment };
  }

  async handleWebhook(req: Request) {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'] as string;
    const body = JSON.stringify(req.body);

    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(body)
      .digest('hex');

    if (expectedSignature !== signature) {
      throw new BadRequestException('Invalid webhook signature');
    }

    const { event, payload } = req.body;

    if (event === 'payment.captured') {
      const { order_id, id: razorpay_payment_id } = payload.payment.entity;
      await this.paymentModel.updateOne(
        { order_id },
        { razorpay_payment_id, status: 'completed' }
      );
    }
  }

  async getPaymentByUser(user_id: string) {
    return await this.paymentModel.find({ user_id }).sort({ createdAt: -1 }).exec();
  }
}
