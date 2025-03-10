import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { CuisineService } from './cuisine.service';
import { CreateCuisineDto } from './dto/create-cuisine.dto';
import { UpdateCuisineDto } from './dto/update-cuisine.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('cuisine')
export class CuisineController {
  constructor(private readonly cuisineService: CuisineService) {}

  @Post()
  async create(@Body() createCuisineDto: CreateCuisineDto) {
    try {
      const data = await this.cuisineService.create(createCuisineDto);
      if (data == 'ALREADY_EXIST') {
        return {
          statusCode: 400,
          status: 'success',
          message: 'Cuisine already exist',
          data: null,
        };
      }
      return {
        statusCode: 200,
        status: 'success',
        message: 'Cuisine created successfully',
        data: data,
      };
    } catch (err) {
      _500_error;
    }
  }
  @Get()
  async findAll() {
    try {
      const data = await this.cuisineService.findAll();
      return {
        statusCode: 200,
        status: 'success',
        message: 'Cuisine fetched successfully',
        data: data,
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('get')
  async findOne(@Body() body: any) {
    try {
      const data = await this.cuisineService.findOne(body.cuisine_id);
      return {
        statusCode: 200,
        status: 'success',
        message: 'Cuisine fetched successfully',
        data: data,
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/update')
  async update(@Body() updateCuisineDto: UpdateCuisineDto) {
    try {
      const data = await this.cuisineService.update(updateCuisineDto);
      return {
        statusCode: 200,
        status: 'success',
        message: 'Cuisine updated successfully',
        data: data,
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/delete')
  remove(updateCuisineDto: UpdateCuisineDto) {
    try {
      return this.cuisineService.remove(updateCuisineDto.cuisine_id);
    } catch (err) {
      return _500_error;
    }
  }
}
