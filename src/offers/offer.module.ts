import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OfferService } from './offer.service';
import { OfferController } from './offer.controller';
import { Offer, OfferSchema } from './schemas/offer.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Offer.name, schema: OfferSchema }]),
  ],
  exports: [
    MongooseModule, // export MongooseModule so CartModule can use it
  ],
  controllers: [OfferController],
  providers: [OfferService],
})
export class OfferModule {}
