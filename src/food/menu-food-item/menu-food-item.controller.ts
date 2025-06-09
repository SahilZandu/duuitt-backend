import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { ManuFoodItemService } from './menu-food-item.service';
import { CreateCategoryFoodDto } from './dto/create-category-food-item.dto';
import { UpdateCategoryFoodDto } from './dto/update-category-food-item.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('category-food-item')
export class ManuFoodItemController {
  constructor(private readonly categoryFoodService: ManuFoodItemService) {}

  @Post()
  async create(@Body() createCategoryFoodDto: CreateCategoryFoodDto) {
    try {
      let data = await this.categoryFoodService.create(createCategoryFoodDto);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Food item added in category successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/all')
  async findAll(@Body() body: { restaurant_id: any }) {
    try {
      let data = await this.categoryFoodService.findAll(body.restaurant_id);
      return {
        statusCode: '200',
        status: 'success',
        data: data,
        message: 'Records fetched successfully',
      };
    } catch (err) {}
  }

  @Post('of-group')
  async findOne(@Body() body: { restaurant_id: any; category_id: any }) {
    if (!body.restaurant_id && !body.category_id) {
      return {
        statusCode: 400,
        status: 'success',
        data: null,
        message: 'Restaurant id and Category id required',
      };
    }
    let data = await this.categoryFoodService.findOne(
      body.restaurant_id,
      body.category_id,
    );
    try {
      return {
        statusCode: 200,
        status: 'success',
        data: data && data[0] ? data[0] : [],
        message: 'Records fetched successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }

  @Post('/update')
  async update(@Body() updateCategoryFoodDto: CreateCategoryFoodDto) {
    const updated = await this.categoryFoodService.update(
      updateCategoryFoodDto,
    );

    if (!updated) {
      return {
        statusCode: 404,
        status: 'error',
        message: 'No matching category-food record found',
        data: null,
      };
    }

    return {
      statusCode: 200,
      status: 'success',
      message: 'Update successful',
      data: updated,
    };
  }

  @Post('/delete')
  async deleteCategoryFoodItem(@Body() body: any) {
    try {
      if (!body.food_category_id && !body.restaurant_id && !body.food_item_id) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Food category id/Restaurant id/Food item id is required',
        };
      }
      let data = await this.categoryFoodService.remove(
        body.restaurant_id,
        body.category_id,
        body.dish_item_id,
      );
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Record deleted successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/delete-menu-item-index')
  async deleteMenuItemIndex(@Body() body: any) {
    try {
      if (
        !body.restaurant_id ||
        !body.category_id ||
        typeof body.index !== 'number'
      ) {
        return {
          statusCode: 400,
          status: 'failed',
          data: null,
          message: 'Restaurant ID, Category ID, and index are required.',
        };
      }

      const result = await this.categoryFoodService.deletemMenuItemIndex(
        body.restaurant_id,
        body.category_id,
        body.index,
      );

      // If result returns a structured error response
      if (
        result &&
        typeof result === 'object' &&
        'statusCode' in result &&
        (result as any).status !== 'success'
      ) {
        return result;
      }

      return {
        statusCode: 200,
        data: result,
        status: 'success',
        message: 'Menu Food dish item index deleted successfully!',
      };
    } catch (err) {
      console.error('Delete menu item index error:', err);
      return {
        statusCode: 500,
        status: 'error',
        data: null,
        message: 'Internal server error',
      };
    }
  }
}
