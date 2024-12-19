import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { _500_error } from 'src/common/utilities/500';
import { Public } from 'src/common/decorators/public.decorator';

@Controller('food-item/category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}
  @Post()
  @Public()
  async create(@Body() createCategoryDto: CreateCategoryDto) {
    try{
      let data= await  this.categoryService.create(createCategoryDto);
      if(data=='ALREADY_EXIST'){
         return {
           statusCode:400,
           status:"success",
           data:null,
           message:"Category already exist"
         }
      }
       return {
          statusCode:200,
          status:"success",
          message:"Category created successfully",
          data:data
       }
    }
    catch(err){
     return _500_error
    }

  }

  @Get()
  findAll() {
    return this.categoryService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.categoryService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateCategoryDto: UpdateCategoryDto) {
    return this.categoryService.update(+id, updateCategoryDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.categoryService.remove(+id);
  }
}
