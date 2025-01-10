import { Module } from '@nestjs/common';
import { DishCategoryService } from './dish-category.service';
import { DishCategoryController } from './dish-category.controller';
import { DishCategorySchema ,DishCategory} from './entities/dish-category.entity';
import { MongooseModule } from '@nestjs/mongoose';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DishCategory.name, schema: DishCategorySchema },

  ])
],  
  controllers: [DishCategoryController],
  providers: [DishCategoryService],
})
export class DishCategoryModule {}
