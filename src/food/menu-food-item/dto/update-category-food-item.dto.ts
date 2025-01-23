import { PartialType } from '@nestjs/mapped-types';
import { CreateCategoryFoodDto } from './create-category-food-item.dto';

export class UpdateCategoryFoodDto extends PartialType(CreateCategoryFoodDto) {}
