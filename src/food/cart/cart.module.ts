import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';
import { Cart, CartSchema } from './entities/cart.entity';
import {
  DishItem,
  DishItemSchema,
} from '../dish-items/entities/dish-item.entity';
import {
  Restaurant,
  RestaurantSchema,
} from '../restaurant/entities/restaurant.entity';
import { Offer, OfferSchema } from '../../offers/schemas/offer.schema'; // ✅ Correct module name
import { Order, OrderSchema } from 'src/order/schema/order.schema';
import {
  FoodOrder,
  FoodOrderSchema,
} from '../food-order/entities/food-order.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Cart.name, schema: CartSchema },
      { name: DishItem.name, schema: DishItemSchema },
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: Offer.name, schema: OfferSchema },
      { name: Order.name, schema: OrderSchema },
      { name: FoodOrder.name, schema: FoodOrderSchema },
    ]),
    // ✅ must match the export name
  ],
  controllers: [CartController],
  providers: [CartService],
})
export class CartModule {}
