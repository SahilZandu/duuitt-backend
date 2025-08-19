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
import {
  DistanceRate,
  DistanceRateSchema,
} from 'src/distance-rate/schemas/distance-rate.schema';
import { Contact, ContactSchema } from 'src/contact/entities/contact.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Cart.name, schema: CartSchema },
      { name: DishItem.name, schema: DishItemSchema },
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: Offer.name, schema: OfferSchema },
      { name: Order.name, schema: OrderSchema },
      { name: FoodOrder.name, schema: FoodOrderSchema },
      { name: DistanceRate.name, schema: DistanceRateSchema },
      { name: Contact.name, schema: ContactSchema },
    ]),
    // ✅ must match the export name
  ],
  controllers: [CartController],
  providers: [CartService],
})
export class CartModule {}
