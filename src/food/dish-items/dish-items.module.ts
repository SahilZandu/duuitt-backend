import { Module } from '@nestjs/common';
import { DishItemsService } from './dish-items.service';
import { DishItemsController } from './dish-items.controller';
import { DishItemSchema ,DishItem} from './entities/dish-item.entity';
import { MongooseModule } from '@nestjs/mongoose';
import {MenuFoodItem,MenuFoodItemSchema} from "../menu-food-item/entities/menu-food-item.entity"
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DishItem.name, schema: DishItemSchema },
      {name:MenuFoodItem.name,schema:MenuFoodItemSchema}

  ])
],  
  controllers: [DishItemsController],
  providers: [DishItemsService],
})
export class DishItemsModule {}
