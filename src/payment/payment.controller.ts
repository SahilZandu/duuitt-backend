import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';

@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('/create-order')
  async createOrder(@Body() createPaymentDto: CreatePaymentDto) {
    return await this.paymentService.createOrder(createPaymentDto);
  }
  @Post('/verify')
  async paymentVerification(verifyPaymentDto: VerifyPaymentDto) {
    return await this.paymentService.verifyPayment(verifyPaymentDto);
  }
  @Get('user/:user_id')
  async getUsersPayment(@Param('user_id') user_id: string) {
    return await this.paymentService.getPaymentByUser(user_id);
  }
}
