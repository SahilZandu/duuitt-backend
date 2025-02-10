import { Module } from '@nestjs/common';
import { FoodOrderService } from './food-order.service';
import { FoodOrderController } from './food-order.controller';
import { FoodOrderSchema,FoodOrder } from '../food-order/entities/food-order.entity';
import { MongooseModule } from '@nestjs/mongoose';
@Module({
  imports:[
    MongooseModule.forFeature([
      { name: FoodOrder.name, schema: FoodOrderSchema },
  ])
  ],
  controllers: [FoodOrderController],
  providers: [FoodOrderService],
})
export class FoodOrderModule {}
