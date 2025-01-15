import { Module } from '@nestjs/common';
import { RestaurantService } from './restaurant.service';
import { RestaurantController } from './restaurant.controller';
import { MongooseModule } from '@nestjs/mongoose';
import {Restaurant,RestaurantSchema} from "../restaurant/entities/restaurant.entity"
import { Vendor,VendorSchema } from '../vendor/entities/vendor.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: Vendor.name, schema: VendorSchema },

  ]),
],
  controllers: [RestaurantController],
  providers: [RestaurantService],
})
export class RestaurantModule {}
