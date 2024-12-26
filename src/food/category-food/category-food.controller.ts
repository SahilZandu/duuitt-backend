import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { CategoryFoodService } from './category-food.service';
import { CreateCategoryFoodDto } from './dto/create-category-food.dto';
import { UpdateCategoryFoodDto } from './dto/update-category-food.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('category-food')
export class CategoryFoodController {
  constructor(private readonly categoryFoodService: CategoryFoodService) {}

  @Post()
  async create(@Body() createCategoryFoodDto: CreateCategoryFoodDto) {
     try{
      let data= await this.categoryFoodService.create(createCategoryFoodDto);       
       return {
          statusCode:200,
          data:data,
          status:"success",
          message:"Food item added in category successfully"
       } 
    }
     catch(err){
       return _500_error
     }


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
