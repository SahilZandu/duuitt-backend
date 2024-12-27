import { Module } from '@nestjs/common';
import { CategoryFoodService } from './category-food-item.service';
import { CategoryFoodController } from './category-food-item.controller';
import { MongooseModule } from '@nestjs/mongoose';
import {CategoryFood,CategoryFoodSchema} from "./entities/category-food-item.entity"
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CategoryFood.name, schema: CategoryFoodSchema },

  ]),
],
  controllers: [CategoryFoodController],
  providers: [CategoryFoodService],
})
export class CategoryFoodModule {}
