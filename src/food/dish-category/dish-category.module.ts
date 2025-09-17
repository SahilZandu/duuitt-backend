import { Module } from '@nestjs/common';
import { DishCategoryService } from './dish-category.service';
import { DishCategoryController } from './dish-category.controller';
import {
  DishCategorySchema,
  DishCategory,
} from './entities/dish-category.entity';
import { MongooseModule } from '@nestjs/mongoose';
import { AwsS3Module } from 'src/aws-s3/aws-s3.module';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DishCategory.name, schema: DishCategorySchema },
    ]),
    AwsS3Module,
  ],
  controllers: [DishCategoryController],
  providers: [DishCategoryService],
})
export class DishCategoryModule {}
