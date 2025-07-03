import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';
import { Cart, CartSchema } from './entities/cart.entity';
import { DishItem, DishItemSchema } from '../dish-items/entities/dish-item.entity';
import { Restaurant, RestaurantSchema } from '../restaurant/entities/restaurant.entity';
import { Offer,OfferSchema } from '../../offers/schemas/offer.schema'; // ✅ Correct module name

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Cart.name, schema: CartSchema },
      { name: DishItem.name, schema: DishItemSchema },
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: Offer.name, schema: OfferSchema },

    ]),
 // ✅ must match the export name
  ],
  controllers: [CartController],
  providers: [CartService],
})
export class CartModule {}
  