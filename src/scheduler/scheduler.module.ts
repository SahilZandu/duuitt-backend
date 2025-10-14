import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SchedulerService } from './scheduler.service';
import { Order, OrderSchema } from '../order/schema/order.schema';
import {
  FoodOrder,
  FoodOrderSchema,
} from '../food/food-order/entities/food-order.entity';
import {
  Restaurant,
  RestaurantSchema,
} from 'src/food/restaurant/entities/restaurant.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Order.name, schema: OrderSchema },
      { name: FoodOrder.name, schema: FoodOrderSchema },
      { name: Restaurant.name, schema: RestaurantSchema },
    ]),
  ],
  providers: [SchedulerService],
})
export class SchedulerModule {}
