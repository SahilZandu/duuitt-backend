import { Controller, Get, Body, HttpStatus, Post } from '@nestjs/common';
import { AboutService } from './about.service';
import { UpdateAboutDto } from './dto/update-about.dto';

@Controller('about')
export class AboutController {
  constructor(private readonly service: AboutService) {}

  @Post()
  async updateAbout(@Body() dto: UpdateAboutDto) {
    try {
      const data = await this.service.updateAbout(dto);
      return {
        status: 'success',
        message: 'About information updated successfully',
        data: data,
        statusCode: HttpStatus.OK,
      };
    } catch (error) {
      console.log('error', error);
    }
  }

  @Get()
  async getAbout() {
    try {
      const data = await this.service.getAbout();
      return {
        statusCode: HttpStatus.OK,
        data,
        message: 'About section fetched successfully',
        status: 'success',
      };
    } catch (err) {
      console.log('error', err);
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        data: null,
        message: err?.message || 'Something went wrong',
        status: 'error',
      };
    }
  }
}
