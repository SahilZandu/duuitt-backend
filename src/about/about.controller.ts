import { Controller, Get, Body, HttpStatus, Post, Query } from '@nestjs/common';
import { AboutService } from './about.service';
import { UpdateAboutDto } from './dto/update-about.dto';
import { Public } from 'src/common/decorators/public.decorator';

@Controller('about')
export class AboutController {
  constructor(private readonly service: AboutService) {}

  @Public()
  @Get()
  async getAbout(@Query('type') type: string) {
    try {
      if (!type) {
        return {
          statusCode: 400,
          data: null,
          message: 'Type is required (vendor, rider, customer)',
          status: 'error',
        };
      }

      const data = await this.service.getAboutByType(type);
      return {
        statusCode: 200,
        data,
        message: 'About section fetched successfully',
        status: 'success',
      };
    } catch (error) {
      return {
        statusCode: 500,
        data: null,
        message: error.message || 'Something went wrong',
        status: 'error',
      };
    }
  }

  @Post()
  async updateAbout(@Body() dto: UpdateAboutDto) {
    try {
      const data = await this.service.updateAboutByType(dto);
      return {
        statusCode: 200,
        data,
        message: 'About section updated successfully',
        status: 'success',
      };
    } catch (error) {
      return {
        statusCode: 500,
        data: null,
        message: error.message || 'Something went wrong',
        status: 'error',
      };
    }
  }
}
