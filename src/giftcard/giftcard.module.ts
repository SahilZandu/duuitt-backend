import { Module } from '@nestjs/common';
import { GiftcardService } from './giftcard.service';
import { GiftcardController } from './giftcard.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { GiftCard, GiftCardSchema } from './schema/giftcard.schema';
import {
  PurchasedGiftCard,
  PurchasedGiftCardSchema,
} from './schema/purchasedGiftcard.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: GiftCard.name, schema: GiftCardSchema },
      { name: PurchasedGiftCard.name, schema: PurchasedGiftCardSchema },
    ]),
  ],
  providers: [GiftcardService],
  controllers: [GiftcardController],
})
export class GiftcardModule {}
