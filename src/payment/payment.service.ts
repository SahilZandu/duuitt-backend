import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import Razorpay from 'razorpay';
import { Payment, PaymentDocument } from './schemas/payment.schema';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import crypto from 'crypto';
import { Request } from 'express';
import getRawBody from 'raw-body';
import { PaymentOrder, PaymentOrderDocument } from './schemas/order.schema';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class PaymentService {
  private readonly razorpay: Razorpay;
  constructor(
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
    @InjectModel(PaymentOrder.name) private paymentOrderModel: Model<PaymentOrderDocument>,
  ) {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      throw new Error('Razorpay API keys are missing in environment variables.');
    }

    this.razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }

  async createOrder(createOrderDto: CreateOrderDto) {
    const { amount, currency } = createOrderDto;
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
      console.log("Order Created:", order);

      const PaymentOrder = new this.paymentOrderModel({
        order_id: order.id,
        razorpay_payment_id: '',
        amount,
        currency,
        receipt: order.receipt,
        status: 'pending',
      });

      await PaymentOrder.save();
      return order;
    } catch (error) {
      console.error('Error creating Razorpay order:', error);
      throw new BadRequestException('Error in creating order');
    }
  }

  async verifyPayment(verifyPaymentDto: VerifyPaymentDto) {
    const { order_id, razorpay_payment_id, razorpay_signature } = verifyPaymentDto;
    console.log("Hitt verify payment");
    console.log("order_id",order_id);
    console.log("razorpay_payment_id",razorpay_payment_id);
    console.log("razorpay_signature",razorpay_signature);

    
    if (!order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new BadRequestException('Invalid verification data');
    }

    const body = `${order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');
    
    
    console.log("expectedSignature :",expectedSignature);
    console.log("razorpay_signature :",razorpay_signature);


    if (expectedSignature !== razorpay_signature) {
      throw new BadRequestException('Invalid payment signature');
    }


    const paymentOrder = await this.paymentOrderModel.findOne({ order_id });
    if (!PaymentOrder) {
      throw new BadRequestException('Payment record not found');
    }

    console.log("paymentOrder :",paymentOrder)
    
    paymentOrder.razorpay_payment_id = razorpay_payment_id;
    paymentOrder.status = 'completed';
    await paymentOrder.save();

    console.log("after paymentOrder :",paymentOrder)

    const payment = new this.paymentModel({
        order_id: paymentOrder.order_id,
        razorpay_payment_id: razorpay_payment_id,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        status: 'completed',
    })
    console.log("Payment schema :",payment);
    await payment.save();

    return { message: 'Payment Verified Successfully', payment };
  }



  async handleWebhook(req: Request) {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new Error('Webhook secret is missing in environment variables.');
    }

    const rawBody = await getRawBody(req);
    const signature = req.headers['x-razorpay-signature'] as string;

    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');

    if (expectedSignature !== signature) {
      throw new BadRequestException('Invalid webhook signature');
    }

    const event = req.body.event;
    const paymentData = req.body.payload.payment.entity;

    if (event === 'payment.captured') {
      const { order_id, id: razorpay_payment_id } = paymentData;
      await this.paymentModel.updateOne(
        { order_id },
        { razorpay_payment_id, status: 'completed' }
      );
      console.log(`Payment ${razorpay_payment_id} captured for Order ${order_id}`);
    } else if (event === 'payment.failed') {
      console.error('Payment Failed:', paymentData);
    }
  }

  
  async getPaymentByUser(user_id: string) {
    return await this.paymentModel.find({ user_id }).sort({ createdAt: -1 }).exec();
  }
}


