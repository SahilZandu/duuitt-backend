import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OfferService } from './offer.service';
import { OfferController } from './offer.controller';
import { Offer, OfferSchema } from './schemas/offer.schema';
import { Restaurant, RestaurantSchema } from 'src/food/restaurant/entities/restaurant.entity';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Offer.name, schema: OfferSchema },
    { name: Restaurant.name, schema: RestaurantSchema }
    ]),
  ],
  exports: [
    MongooseModule, // export MongooseModule so CartModule can use it
  ],
  controllers: [OfferController],
  providers: [OfferService],
})
export class OfferModule { }
