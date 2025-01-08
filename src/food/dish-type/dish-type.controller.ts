import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { DishTypeService } from './dish-type.service';
import { CreateDishTypeDto } from './dto/create-dish-type.dto';
import { UpdateDishTypeDto } from './dto/update-dish-type.dto';

@Controller('dish-type')
export class DishTypeController {
  constructor(private readonly dishTypeService: DishTypeService) {}

  @Post()
  create(@Body() createDishTypeDto: CreateDishTypeDto) {
    return this.dishTypeService.create(createDishTypeDto);
  }

  @Get()
  findAll() {
    return this.dishTypeService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.dishTypeService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateDishTypeDto: UpdateDishTypeDto) {
    return this.dishTypeService.update(+id, updateDishTypeDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.dishTypeService.remove(+id);
  }
}
