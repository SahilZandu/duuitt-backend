import { Module } from '@nestjs/common';
import { FoodOrderService } from './food-order.service';
import { FoodOrderController } from './food-order.controller';
import { FoodOrderSchema,FoodOrder } from '../food-order/entities/food-order.entity';
import { MongooseModule } from '@nestjs/mongoose';
import { CartSchema,Cart } from '../cart/entities/cart.entity';
import { DishCategory,DishCategorySchema } from '../dish-category/entities/dish-category.entity';
import { DishItem,DishItemSchema } from '../dish-items/entities/dish-item.entity';
import { Rider,RiderSchema } from 'src/riders/entities/rider.schema';
@Module({
  imports:[
    MongooseModule.forFeature([
      { name: FoodOrder.name, schema: FoodOrderSchema },
      {name:Cart.name,schema:CartSchema},
      { name:DishCategory.name,schema:DishCategorySchema},
      {name:DishItem.name,schema:DishItemSchema},
      {name:Rider.name,schema:RiderSchema}
    ])
  ],
  controllers: [FoodOrderController],
  providers: [FoodOrderService],
})
export class FoodOrderModule {}
