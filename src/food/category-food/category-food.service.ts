import { Injectable } from '@nestjs/common';
import { CreateCategoryFoodDto } from './dto/create-category-food.dto';
import { UpdateCategoryFoodDto } from './dto/update-category-food.dto';

@Injectable()
export class CategoryFoodService {
  create(createCategoryFoodDto: CreateCategoryFoodDto) {
    return 'This action adds a new categoryFood';
  }

  findAll() {
    return `This action returns all categoryFood`;
  }

  findOne(id: number) {
    return `This action returns a #${id} categoryFood`;
  }

  update(id: number, updateCategoryFoodDto: UpdateCategoryFoodDto) {
    return `This action updates a #${id} categoryFood`;
  }

  remove(id: number) {
    return `This action removes a #${id} categoryFood`;
  }
}
