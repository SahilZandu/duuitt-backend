import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { GiftcardService } from './giftcard.service';
import { PurchaseGiftCardDto } from './dto/purchase-giftcard.dto';
import { CreateGiftCardDto } from './dto/create-giftcard.dto';

@Controller('giftcard')
export class GiftcardController {
  constructor(private readonly giftCardService: GiftcardService) {}
  @Post('admin/create')
  async createGiftCard(@Body() dto: CreateGiftCardDto) {
    const data = await this.giftCardService.createGiftCard(dto);
    return {
      statusCode: 200,
      data: data,
      message: 'Gift card created successfully',
      status: 'success',
    };
  }

  @Get('all')
  async getAllGiftCards() {
    const data = await this.giftCardService.getAllGiftCards();
    return {
      statusCode: 200,
      data: data,
      message: 'Gift cards retrieved successfully',
      status: 'success',
    };
  }

  @Post('purchase')
  async purchaseGiftCard(@Body() dto: PurchaseGiftCardDto) {
    const data = await this.giftCardService.purchaseGiftCard(dto);
    return {
      statusCode: 200,
      data: data,
      message: 'Gift card purchased successfully',
      status: 'success',
    };
  }

  @Get('customer/purchased/all')
  async getAllCustomerPurchasedGiftCards() {
    const data = await this.giftCardService.getAllCustomerPurchasedGiftCards();
    return {
      statusCode: 200,
      data: data,
      message: 'All purchased gift cards retrieved successfully',
      status: 'success',
    };
  }

  @Get('customer/purchased/:customerId')
  async getCustomerPurchasedGiftCards(@Param('customerId') customerId: string) {
    const data =
      await this.giftCardService.getCustomerPurchasedGiftCards(customerId);
    return {
      statusCode: 200,
      data: data,
      message: 'Purchased gift cards retrieved successfully',
      status: 'success',
    };
  }

  @Get('customer/:customerId')
  async getCustomerGiftCards(@Param('customerId') customerId: string) {
    const data = await this.giftCardService.getCustomerGiftCards(customerId);
    return {
      statusCode: 200,
      data: data,
      message: 'Gift cards retrieved successfully',
      status: 'success',
    };
  }
}
