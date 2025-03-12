import { Injectable } from '@nestjs/common';
import { PurchasedGiftCard } from './schema/purchasedGiftcard.schema';
import { GiftCard } from './schema/giftcard.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateGiftCardDto } from './dto/create-giftcard.dto';
import { PurchaseGiftCardDto } from './dto/purchase-giftcard.dto';

@Injectable()
export class GiftcardService {
  constructor(
    @InjectModel(GiftCard.name) private giftCardModel: Model<GiftCard>,
    @InjectModel(PurchasedGiftCard.name)
    private purchasedGiftCardModel: Model<PurchasedGiftCard>,
  ) {}
  async createGiftCard(dto: CreateGiftCardDto) {
    const giftCard = await new this.giftCardModel(dto);
    return await giftCard.save();
  }

  async getAllGiftCards() {
    return await this.giftCardModel.find().exec();
  }

  async purchaseGiftCard(dto: PurchaseGiftCardDto) {
    const purchasedGiftCard = await new this.purchasedGiftCardModel(dto);
    return await purchasedGiftCard.save();
  }

  async getAllCustomerPurchasedGiftCards() {
    return await this.purchasedGiftCardModel
      .find()
      .populate('giftCardId')
      .exec();
  }

  async getCustomerPurchasedGiftCards(customerId: string) {
    return await this.purchasedGiftCardModel
      .find({ customerId })
      .populate('giftCardId')
      .exec();
  }

  async getCustomerGiftCards(customerId: string) {
    return await this.purchasedGiftCardModel.find({ customerId }).exec();
  }
}
