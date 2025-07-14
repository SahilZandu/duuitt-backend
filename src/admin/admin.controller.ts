import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
  Query,
  HttpException,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { _500_error } from 'src/common/utilities/500';
import { Public } from 'src/common/decorators/public.decorator';
import { BannerDto } from 'src/food/vendor/dto/banner.dto';
import { Banner } from 'src/food/vendor/entities/banner.schema';
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService,) { }

  @Public()
  @Post()
  async create(@Body() createAdminDto: CreateAdminDto, @Req() req: any) {
    try {
      let data = await this.adminService.create(createAdminDto, req);

      if (data === 'ALREADY_EXIST') {
        throw new BadRequestException('Record already exists');
      }

      return {
        statusCode: 201,
        status: 'success',
        message: 'Admin registered successfully',
        data: data,
      };
    } catch (err) {
      console.error('Create Admin Error:', err);
      throw new InternalServerErrorException('Something went wrong');
    }
  }

  @Public()
  @Post('/login')
  async login(
    @Body() body: { email: string; password: string },
    @Req() req: any,
  ) {
    try {
      const data = await this.adminService.login(body.email, body.password, req);

      if (data === 'NOT_FOUND') {
        throw new NotFoundException('Admin not found');
      }

      if (data === 'PASSWORD_NOT_FOUND') {
        throw new BadRequestException('Incorrect password');
      }

      return {
        statusCode: 200,
        status: 'success',
        message: 'Admin logged in successfully',
        data,
      };
    } catch (err) {
      console.error('Login Error:', err);

      // 🔁 Re-throw known HTTP errors (like BadRequestException)
      if (err instanceof HttpException) {
        throw err;
      }

      // ❌ Only throw generic error for unexpected issues
      throw new InternalServerErrorException('Something went wrong');
    }
  }
  @Get()
  findAll() {
    return this.adminService.findAll();
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateAdminDto: UpdateAdminDto) {
    return this.adminService.update(+id, updateAdminDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.adminService.remove(+id);
  }

  @Public()
  @Get('info')
  async info() {
    try {
      let data = await this.adminService.info();
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Information reterieved successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('dashboard-data')
  async getDashboardData(
    @Body('startDate') startDate?: string,
    @Body('endDate') endDate?: string,
  ) {
    try {
      console.log({ startDate, endDate }, 'this is the body');

      const data = await this.adminService.dashboardInfo(startDate, endDate);

      return {
        statusCode: 200,
        status: 'success',
        data,
        message: 'Dashboard data retrieved successfully',
      };
    } catch (err) {
      console.error(err);
      return _500_error;
    }
  }
  @Post('banner')
  async createRestaruretBanner(@Body() bannerDto: BannerDto) {
    try {
      const banner = await this.adminService.createBanner(bannerDto);

      return {
        statusCode: 200,
        data: banner,
        status: 'success',
        message: 'Banner created successfully',
      };
    } catch (err) {
      console.error(err);
      return {
        statusCode: 500,
        data: null,
        status: 'error',
        message: 'Internal server error',
      };
    }
  }

  @Get('banners')
  @Public()
  async getBanners(@Query('restaurant_id') restaurant_id: string) {
    return await this.adminService.getBanners(restaurant_id);
  }

}
