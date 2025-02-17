import { Module } from '@nestjs/common';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';
import {Cart,CartSchema} from "./entities/cart.entity"
import {MongooseModule} from "@nestjs/mongoose"
import { DishItem,DishItemSchema } from '../dish-items/entities/dish-item.entity';
@Module({
  imports:[
    MongooseModule.forFeature([
     
      {name:Cart.name,schema:CartSchema },
      {name:DishItem.name,schema:DishItemSchema}
    ])

  ],
  controllers: [CartController],
  providers: [CartService],
})
export class CartModule {}
