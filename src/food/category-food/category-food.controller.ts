import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { CategoryFoodService } from './category-food.service';
import { CreateCategoryFoodDto } from './dto/create-category-food.dto';
import { UpdateCategoryFoodDto } from './dto/update-category-food.dto';

@Controller('category-food')
export class CategoryFoodController {
  constructor(private readonly categoryFoodService: CategoryFoodService) {}

  @Post()
  create(@Body() createCategoryFoodDto: CreateCategoryFoodDto) {
    return this.categoryFoodService.create(createCategoryFoodDto);
  }

  @Get()
  findAll() {
    return this.categoryFoodService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.categoryFoodService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateCategoryFoodDto: UpdateCategoryFoodDto) {
    return this.categoryFoodService.update(+id, updateCategoryFoodDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.categoryFoodService.remove(+id);
  }
}
