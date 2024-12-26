import { Module } from '@nestjs/common';
import { CategoryFoodService } from './category-food.service';
import { CategoryFoodController } from './category-food.controller';
import { MongooseModule } from '@nestjs/mongoose';
import {CategoryFood,CategoryFoodSchema} from "./entities/category-food.entity"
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
