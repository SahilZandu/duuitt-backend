import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ReviewService } from './review.service';
import { ReviewController } from './review.controller';
import { Review, ReviewSchema } from './schemas/review.schema';
import { Riderreview, RiderreviewSchema } from './schemas/riderreview.schema';
import { Order, OrderSchema } from 'src/order/schema/order.schema';
import {
  FoodOrder,
  FoodOrderSchema,
} from 'src/food/food-order/entities/food-order.entity';
import {
  DishItem,
  DishItemSchema,
} from 'src/food/dish-items/entities/dish-item.entity';
import { Rider, RiderSchema } from 'src/riders/entities/rider.schema'; // Import Rider schema

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Review.name, schema: ReviewSchema },
      { name: Riderreview.name, schema: RiderreviewSchema },
    ]),
    MongooseModule.forFeature([{ name: Order.name, schema: OrderSchema }]),
    MongooseModule.forFeature([
      { name: FoodOrder.name, schema: FoodOrderSchema },
    ]),
    MongooseModule.forFeature([
      { name: DishItem.name, schema: DishItemSchema },
    ]),
    MongooseModule.forFeature([{ name: Rider.name, schema: RiderSchema }]), // Add Rider schema to the imports
  ],
  controllers: [ReviewController],
  providers: [ReviewService],
})
export class ReviewModule {}
