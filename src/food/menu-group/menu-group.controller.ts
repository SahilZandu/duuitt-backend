import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { MenuGroupService } from './menu-group.service';
import { CreateManuGroupDto } from './dto/craete-menu-group.dto';
import { UpdateManuGroupDtoDto } from './dto/update-menu-group.dto';
import { _500_error } from 'src/common/utilities/500';
import { Public } from 'src/common/decorators/public.decorator';
import mongoose from 'mongoose';

@Controller('food-item/category')
export class MenuGroupController {
  constructor(private readonly menuGroupService: MenuGroupService) {}
  @Post()
  async create(@Body() createMenuGroupDto: CreateManuGroupDto) {
    try {
      createMenuGroupDto.restaurant_id = new mongoose.Types.ObjectId(
        createMenuGroupDto.restaurant_id,
      );
      let data = await this.menuGroupService.create(createMenuGroupDto);
      if (data == 'ALREADY_EXIST') {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Category already exist',
        };
      }
      return {
        statusCode: 200,
        status: 'success',
        message: 'Category created successfully',
        data: data,
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/all')
  async findAll(@Body() body: { restaurant_id: any }) {
    try {
      let data = await this.menuGroupService.findAll(body);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Record fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('get')
  async findOne(@Body() body: { restaurant_id: any; catgory_id: any }) {
    try {
      let data = await this.menuGroupService.findOne(body);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Record fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('update')
  async update(@Body() updateCategoryDto: UpdateManuGroupDtoDto) {
    try {
      let data = await this.menuGroupService.update(updateCategoryDto);
      if (data == 'ALREADY_EXIST') {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Category already exist',
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        message: 'Category updated successfully',
        data: data,
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('delete')
  async remove(@Body() body: { restaurant_id: string; category_id: string }) {
    try {
      const result = await this.menuGroupService.remove(body);

      if (result && result.deletedCount > 0) {
        return {
          statusCode: 201,
          status: 'success',
          message: 'Record deleted successfully',
        };
      }

      return {
        statusCode: 400,
        status: 'failed',
        data: null,
        message: 'Record not found or cannot be deleted',
      };
    } catch (err) {
      console.error('Delete error:', err);
      return {
        statusCode: 500,
        status: 'error',
        data: null,
        message: 'Internal Server Error',
      };
    }
  }

  @Post('update-status')
  async updateStatus(
    @Body() body: { restaurant_id: any; category_id: any; status: boolean },
  ) {
    try {
      let data = await this.menuGroupService.updateStatus(body);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Category status updated successfully',
      };
    } catch (err) {}
  }
}
