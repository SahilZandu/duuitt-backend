import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Res,
  Headers,
  Req,
} from '@nestjs/common';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { Response, Request } from 'express';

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
    @Res() res: Response,
  ) {
    const data = await this.paymentService.verifyPayment(verifyPaymentDto);
    return res.status(200).json({
      statusCode: 200,
      data,
      status: 'success',
      message: 'Payment verified successfully',
    });
  }

  @Post('/webhook')
  async handleWebhook(@Req() req: Request) {
    await this.paymentService.handleWebhook(req.body);
    return { message: 'Webhook received' };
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
