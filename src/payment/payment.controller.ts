import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { Response } from 'express';

@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('/create-order')
  async createOrder(@Body() createPaymentDto: CreatePaymentDto) {
    const data = await this.paymentService.createOrder(createPaymentDto);
    return {
      statusCode: 200,
      data,
      status: 'success',
      message: 'Order created successfully',
    };
  }
  @Post('/verify')
  async paymentVerification(
    @Body() verifyPaymentDto: VerifyPaymentDto,
    res: Response,
  ) {
    const data = await this.paymentService.verifyPayment(verifyPaymentDto, res);
    return {
      statusCode: 200,
      data,
      status: 'success',
      message: 'Payment verified successfully',
    };
  }
  @Get('user/:user_id')
  async getUsersPayment(@Param('user_id') user_id: string) {
    const data = await this.paymentService.getPaymentByUser(user_id);
    return {
      statusCode: 200,
      data,
      status: 'success',
      message: 'Payment details fetched successfully',
    };
  }

  @Get('getkey')
  async getRazorpayKey() {
    return {
      statusCode: 200,
      data: { key: process.env.RAZORPAY_KEY_ID || '' },
      status: 'success',
      message: 'Key sent successfully',
    };
  }
}
