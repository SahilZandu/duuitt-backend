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
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { AdminService } from './admin.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { _500_error } from 'src/common/utilities/500';
import { Public } from 'src/common/decorators/public.decorator';
import { BannerDto } from 'src/food/vendor/dto/banner.dto';
import { Banner } from 'src/food/vendor/entities/banner.schema';
import {
  AnyFilesInterceptor,
  FilesInterceptor,
} from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import path, { extname } from 'path';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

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
      const data = await this.adminService.login(
        body.email,
        body.password,
        req,
      );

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
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: diskStorage({
        destination: './public/uploads/banners',
        filename: (req, file, cb) => {
          const ext = path.extname(file.originalname);
          cb(null, `${uuidv4()}${ext}`);
        },
      }),
    }),
  )
  async createBanner(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: any,
  ) {
    // Map banner images (all files named "banner_images")
    const bannerImages = files
      .filter((f) => f.fieldname === 'banner_images')
      .map((file) => `/public/uploads/banners/${file.filename}`);

    // Handle additional details
    let additional_details: any[] = [];
    if (body.additional_details) {
      if (typeof body.additional_details === 'string') {
        additional_details = JSON.parse(body.additional_details);
      } else {
        additional_details = body.additional_details;
      }
    }

    // ✅ Attach uploaded detail images (overwrite image field)
    additional_details = additional_details.map((d) => {
      if (d.image) {
        const file = files.find((f) => f.fieldname === d.image); // e.g. file_0
        if (file) {
          d.image = `/public/uploads/banners/${file.filename}`;
        } else {
          d.image = null;
        }
      }
      return d;
    });

    const bannerDto = plainToInstance(BannerDto, {
      ...body,
      image_urls: bannerImages,
      additional_details,
    });

    const errors = await validate(bannerDto);
    if (errors.length > 0) {
      return {
        statusCode: 400,
        status: 'failure',
        message: Object.values(errors[0].constraints)[0],
        data: null,
      };
    }

    return this.adminService.createBanner(bannerDto);
  }

  // async createBanner(
  //   @UploadedFiles() files: Express.Multer.File[],
  //   @Body() body: any, // Don't validate here
  // ) {
  //   const image_urls = files.map(
  //     (file) => `/public/uploads/banners/${file.filename}`,
  //   );

  //   // Construct full DTO manually
  //   const bannerDto = plainToInstance(BannerDto, {
  //     ...body,
  //     image_urls,
  //   });

  //   // ✅ Validate manually
  //   const errors = await validate(bannerDto);
  //   if (errors.length > 0) {
  //     return {
  //       statusCode: 400,
  //       status: 'failure',
  //       message: Object.values(errors[0].constraints)[0],
  //       data: null,
  //     };
  //   }

  //   return this.adminService.createBanner(bannerDto);
  // }

  @Public()
  @Get('banners')
  async getBanners() {
    try {
      console.log('Controller: getBanners called');

      const banners = await this.adminService.getBanners();

      return {
        statusCode: 200,
        status: 'success',
        data: banners,
        message: 'Banners fetched successfully',
      };
    } catch (err) {
      console.error('Error in controller:', err);
      throw new InternalServerErrorException({
        statusCode: 500,
        status: 'error',
        message: 'Failed to fetch banners',
        error: err.message,
      });
    }
  }

  @Delete('banner/:id')
  async deleteBanner(@Param('id') id: string) {
    try {
      const result = await this.adminService.deleteBanner(id);

      if (!result) {
        throw new NotFoundException({
          statusCode: 404,
          status: 'error',
          message: 'Banner not found or already deleted',
        });
      }

      return {
        statusCode: 200,
        status: 'success',
        message: 'Banner deleted successfully',
      };
    } catch (err) {
      console.error('Error deleting banner:', err);
      throw new InternalServerErrorException({
        statusCode: err.statusCode || 500,
        status: 'error',
        message: err.message || 'Failed to delete banner',
      });
    }
  }
}
