import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { DishesService } from './dishes.service';
import { CreateDishDto } from './dto/create-dish.dto';
import { UpdateDishDto } from './dto/update-dish.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('dishes')
export class DishesController {
  constructor(private readonly dishesService: DishesService) {}

  @Post()
  async create(@Body() createDishDto: CreateDishDto) {
    try {
      let data = await this.dishesService.create(createDishDto);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Dish created successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Get('/all')
  async findAll() {
    try {
      let data = await this.dishesService.findAll();
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Dish fetched  successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/get')
  async findOne(@Body() body: any) {
    try {
      let data = await this.dishesService.findOne(body.dish_id);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Dish fetched  successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('update')
  async update(@Body() updateDishDto: UpdateDishDto) {
    try {
      let data = await this.dishesService.update(updateDishDto);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Dish updated  successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/delete')
  async remove(@Body() body: any) {
    try {
      let data = await this.dishesService.remove(body.dish_id);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Dish deleted  successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
}
