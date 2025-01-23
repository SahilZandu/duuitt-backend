import { Module } from '@nestjs/common';
import { ManuFoodItemService } from './menu-food-item.service';
import { ManuFoodItemController } from './menu-food-item.controller';
import { MongooseModule } from '@nestjs/mongoose';
import {MenuFoodItem,MenuFoodItemSchema} from "./entities/menu-food-item.entity"
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MenuFoodItem.name, schema: MenuFoodItemSchema },

  ]),
],
  controllers: [ManuFoodItemController],
  providers: [ManuFoodItemService],
})
export class MenuFoodItemModule {}
