import { Module } from '@nestjs/common';
import { RestaurantService } from './restaurant.service';
import { RestaurantController } from './restaurant.controller';
import { MongooseModule } from '@nestjs/mongoose';
import {Restaurant,RestaurantSchema} from "../restaurant/entities/restaurant.entity"
import { Vendor,VendorSchema } from '../vendor/entities/vendor.schema';
import {CustomerLikeRestaurant,CustomerLikeRestaurantSchema} from "../restaurant/entities/curtomer-like-restaurant"
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: Vendor.name, schema: VendorSchema },
      {name:CustomerLikeRestaurant.name,schema:CustomerLikeRestaurantSchema}

  ]),
],
  controllers: [RestaurantController],
  providers: [RestaurantService],
})
export class RestaurantModule {}
