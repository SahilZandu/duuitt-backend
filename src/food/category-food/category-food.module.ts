import { Module } from '@nestjs/common';
import { CategoryFoodService } from './category-food.service';
import { CategoryFoodController } from './category-food.controller';

@Module({
  controllers: [CategoryFoodController],
  providers: [CategoryFoodService],
})
export class CategoryFoodModule {}
