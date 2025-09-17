import { Module } from '@nestjs/common';
import { FoodItemService } from './food-item.service';
import { FoodItemController } from './food-item.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { FoodItem, FoodItemSchema } from './entities/food-item.entity';
import {
  MenuFoodItem,
  MenuFoodItemSchema,
} from '../menu-food-item/entities/menu-food-item.entity';
import {
  MenuGroup,
  MenuGroupSchema,
} from '../menu-group/entities/menu-group.entity';
import {
  DishItem,
  DishItemSchema,
} from '../dish-items/entities/dish-item.entity';
import { AwsS3Module } from 'src/aws-s3/aws-s3.module';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FoodItem.name, schema: FoodItemSchema },
      { name: MenuFoodItem.name, schema: MenuFoodItemSchema },
      { name: MenuGroup.name, schema: MenuGroupSchema },
      { name: DishItem.name, schema: DishItemSchema },
    ]),
    AwsS3Module,
  ],
  controllers: [FoodItemController],
  providers: [FoodItemService],
})
export class FoodItemModule {}
