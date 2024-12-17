import { Module } from '@nestjs/common';
import { FoodItemService } from './food-item.service';
import { FoodItemController } from './food-item.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { FoodItem,FoodItemSchema } from './entities/food-item.entity';
@Module({
  imports:[
    MongooseModule.forFeature([
      { name: FoodItem.name, schema: FoodItemSchema },

  ])
  ],
  controllers: [FoodItemController],
  providers: [FoodItemService],
})
export class FoodItemModule {}
