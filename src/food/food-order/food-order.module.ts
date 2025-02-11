import { Module } from '@nestjs/common';
import { FoodOrderService } from './food-order.service';
import { FoodOrderController } from './food-order.controller';
import { FoodOrderSchema,FoodOrder } from '../food-order/entities/food-order.entity';
import { MongooseModule } from '@nestjs/mongoose';
import { CartSchema,Cart } from '../cart/entities/cart.entity';
@Module({
  imports:[
    MongooseModule.forFeature([
      { name: FoodOrder.name, schema: FoodOrderSchema },
      {name:Cart.name,schema:CartSchema}
    ])
  ],
  controllers: [FoodOrderController],
  providers: [FoodOrderService],
})
export class FoodOrderModule {}
