import { PartialType } from '@nestjs/mapped-types';
import { CreateCategoryFoodDto } from './create-category-food.dto';

export class UpdateCategoryFoodDto extends PartialType(CreateCategoryFoodDto) {}
