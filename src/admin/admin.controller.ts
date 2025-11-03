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
import { S3Service } from 'src/aws-s3/s3.service';
import { memoryStorage } from 'multer';
import sharp from 'sharp';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly s3Service: S3Service,
  ) {}

  /**
   * Resize image based on image_size dimensions
   */
  private async resizeImage(
    file: Express.Multer.File,
    imageSize: { height?: string; width?: string },
  ): Promise<Buffer> {
    try {
      // Validate file buffer
      if (!file || !file.buffer || file.buffer.length === 0) {
        throw new Error('Invalid file buffer');
      }

      // Ensure imageSize is a plain object (avoid circular references)
      const sizeObj = imageSize && typeof imageSize === 'object' 
        ? { height: imageSize.height, width: imageSize.width }
        : { height: '100%', width: '22%' };

      const baseWidth = 1200; // Base width for percentage calculations
      const baseHeight = 1080; // Base height for percentage calculations

      let targetWidth: number | null = null;
      let targetHeight: number | null = null;

      // Parse width
      if (sizeObj.width && typeof sizeObj.width === 'string') {
        if (sizeObj.width.endsWith('%')) {
          const percent = parseFloat(sizeObj.width);
          if (!isNaN(percent)) {
            targetWidth = Math.round((baseWidth * percent) / 100);
          }
        } else {
          const parsed = parseInt(sizeObj.width, 10);
          if (!isNaN(parsed)) {
            targetWidth = parsed;
          }
        }
      }

      // Parse height
      if (sizeObj.height && typeof sizeObj.height === 'string') {
        if (sizeObj.height.endsWith('%')) {
          const percent = parseFloat(sizeObj.height);
          if (!isNaN(percent)) {
            targetHeight = Math.round((baseHeight * percent) / 100);
          }
        } else {
          const parsed = parseInt(sizeObj.height, 10);
          if (!isNaN(parsed)) {
            targetHeight = parsed;
          }
        }
      }

      // Resize image maintaining aspect ratio
      const image = sharp(file.buffer);

      // Calculate dimensions maintaining aspect ratio
      if (targetWidth && targetHeight) {
        // If both dimensions specified, fit within while maintaining aspect ratio
        const resizeOptions: sharp.ResizeOptions = {
          fit: 'inside',
          withoutEnlargement: true,
        };
        return await image
          .resize(targetWidth, targetHeight, resizeOptions)
          .toBuffer();
      } else if (targetWidth) {
        // If only width specified
        return await image
          .resize(targetWidth, null, { withoutEnlargement: true })
          .toBuffer();
      } else if (targetHeight) {
        // If only height specified
        return await image
          .resize(null, targetHeight, { withoutEnlargement: true })
          .toBuffer();
      }

      // If no dimensions specified, return original
      return file.buffer;
    } catch (error) {
      console.error('Error resizing image:', error);
      // Return original buffer if resize fails
      return file.buffer;
    }
  }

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

  // @Post('banner')
  // @UseInterceptors(
  //   AnyFilesInterceptor({
  //     storage: diskStorage({
  //       destination: './public/uploads/banners',
  //       filename: (req, file, cb) => {
  //         const ext = path.extname(file.originalname);
  //         cb(null, `${uuidv4()}${ext}`);
  //       },
  //     }),
  //   }),
  // )
  // async createBanner(
  //   @UploadedFiles() files: Express.Multer.File[],
  //   @Body() body: any,
  // ) {
  //   // Map banner images (all files named "banner_images")
  //   const bannerImages = files
  //     .filter((f) => f.fieldname === 'banner_images')
  //     .map((file) => `/public/uploads/banners/${file.filename}`);

  //   // Handle additional details
  //   let additional_details: any[] = [];
  //   if (body.additional_details) {
  //     if (typeof body.additional_details === 'string') {
  //       additional_details = JSON.parse(body.additional_details);
  //     } else {
  //       additional_details = body.additional_details;
  //     }
  //   }

  //   // ✅ Attach uploaded detail images (overwrite image field)
  //   additional_details = additional_details.map((d) => {
  //     if (d.image) {
  //       const file = files.find((f) => f.fieldname === d.image); // e.g. file_0
  //       if (file) {
  //         d.image = `/public/uploads/banners/${file.filename}`;
  //       } else {
  //         d.image = null;
  //       }
  //     }
  //     return d;
  //   });

  //   const bannerDto = plainToInstance(BannerDto, {
  //     ...body,
  //     image_urls: bannerImages,
  //     additional_details,
  //   });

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

  @Post('banner')
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: memoryStorage(), // temporary memory storage
    }),
  )
  async createBanner(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: any,
  ) {
    // Set default image_size if not provided
    const image_size = body.image_size || { height: '100%', width: '22%' };

    // Upload all banner images to S3 with resizing
    const bannerImages: string[] = [];
    const bannerFiles = files.filter((f) => f.fieldname === 'banner_images');

    for (const file of bannerFiles) {
      // Resize image according to image_size
      const resizedBuffer = await this.resizeImage(file, image_size);

      // Create a new file object with resized buffer
      const resizedFile: Express.Multer.File = {
        ...file,
        buffer: resizedBuffer,
      };

      const uploaded = await this.s3Service.uploadFile(resizedFile);
      bannerImages.push(uploaded.url); // full S3 URL
    }

    // Handle additional_details
    let additional_details: any[] = [];
    if (body.additional_details) {
      additional_details =
        typeof body.additional_details === 'string'
          ? JSON.parse(body.additional_details)
          : body.additional_details;
    }

    // Attach uploaded detail images to S3 URLs (also resize them)
    additional_details = await Promise.all(
      additional_details.map(async (d) => {
        if (d.image) {
          const file = files.find((f) => f.fieldname === d.image);
          if (file) {
            // Resize detail images according to image_size
            const resizedBuffer = await this.resizeImage(file, image_size);
            const resizedFile: Express.Multer.File = {
              ...file,
              buffer: resizedBuffer,
            };
            const uploaded = await this.s3Service.uploadFile(resizedFile);
            d.image = uploaded.url; // full S3 URL
          } else {
            d.image = null;
          }
        }
        return d;
      }),
    );

    // Handle expireAt - default to null if not provided or empty
    const expireAt = body.expireAt
      ? typeof body.expireAt === 'string' && body.expireAt.trim() === ''
        ? null
        : body.expireAt
      : null;

    const bannerDto = plainToInstance(BannerDto, {
      ...body,
      image_urls: bannerImages,
      additional_details,
      image_size,
      status: body.status || 'active',
      expireAt,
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

  @Public()
  @Get('banners')
  async getBanners() {
    try {
      const banners = await this.adminService.getBanners();

      return {
        statusCode: 200,
        status: 'success',
        data: banners,
        message: 'Banners fetched successfully',
      };
    } catch (err) {
      //  console.error('Error in controller:', err);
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
      // console.error('Error deleting banner:', err);
      throw new InternalServerErrorException({
        statusCode: err.statusCode || 500,
        status: 'error',
        message: err.message || 'Failed to delete banner',
      });
    }
  }

  @Get('banner/:id')
  async getBannerById(@Param('id') id: string) {
    try {
      const banner = await this.adminService.getBannerById(id);
      if (!banner) {
        return {
          statusCode: 404,
          status: 'error',
          message: 'Banner not found',
        };
      }
      return {
        statusCode: 200,
        status: 'success',
        data: banner,
        message: 'Banner fetched successfully',
      };
    } catch (err) {
      // console.error('Error in controller:', err);
      return {
        statusCode: err.statusCode || 500,
        status: 'error',
        message: err.message || 'Failed to fetch banner',
      };
    }
  }

  // @Post('banner/update')
  // @UseInterceptors(
  //   AnyFilesInterceptor({
  //     storage: diskStorage({
  //       destination: './public/uploads/banners',
  //       filename: (req, file, cb) => {
  //         const ext = path.extname(file.originalname);
  //         cb(null, `${uuidv4()}${ext}`);
  //       },
  //     }),
  //   }),
  // )
  // async updateBanner(
  //   @UploadedFiles() files: Express.Multer.File[],
  //   @Body() body: any,
  // ) {
  //   // Check if ID is provided in body
  //   if (!body.id) {
  //     return {
  //       statusCode: 400,
  //       status: 'failure',
  //       message: 'Banner ID is required',
  //       data: null,
  //     };
  //   }

  //   // Get existing banner to preserve current images if no new ones uploaded
  //   const existingBanner = await this.adminService.getBannerById(body.id);
  //   if (!existingBanner) {
  //     return {
  //       statusCode: 404,
  //       status: 'failure',
  //       message: 'Banner not found',
  //       data: null,
  //     };
  //   }

  //   // Map new banner images (all files named "banner_images")
  //   const newBannerImages = files
  //     .filter((f) => f.fieldname === 'banner_images')
  //     .map((file) => `/public/uploads/banners/${file.filename}`);

  //   // Use new images if uploaded, otherwise keep existing ones
  //   const bannerImages =
  //     newBannerImages.length > 0 ? newBannerImages : existingBanner.image_urls;

  //   // Handle additional details
  //   let additional_details: any[] = [];
  //   if (body.additional_details) {
  //     if (typeof body.additional_details === 'string') {
  //       additional_details = JSON.parse(body.additional_details);
  //     } else {
  //       additional_details = body.additional_details;
  //     }
  //   } else {
  //     // Keep existing additional_details if not provided
  //     additional_details = existingBanner.additional_details || [];
  //   }

  //   // ✅ Attach uploaded detail images (overwrite image field)
  //   additional_details = additional_details.map((d, index) => {
  //     if (d.image) {
  //       const file = files.find((f) => f.fieldname === d.image); // e.g. file_0
  //       if (file) {
  //         d.image = `/public/uploads/banners/${file.filename}`;
  //       } else if (
  //         typeof d.image === 'string' &&
  //         d.image.startsWith('/public/uploads/banners/')
  //       ) {
  //         // Keep existing image path if no new file uploaded
  //         d.image = d.image;
  //       } else {
  //         // If it's from existing banner and no new file, preserve it
  //         const existingDetail = existingBanner.additional_details?.[index];
  //         d.image = existingDetail?.image || null;
  //       }
  //     }
  //     return d;
  //   });

  //   // Create DTO excluding the ID field (ID is not part of the DTO)
  //   const { id, ...updateData } = body;
  //   const bannerDto = plainToInstance(BannerDto, {
  //     ...updateData,
  //     image_urls: bannerImages,
  //     additional_details,
  //   });

  //   const errors = await validate(bannerDto);
  //   if (errors.length > 0) {
  //     return {
  //       statusCode: 400,
  //       status: 'failure',
  //       message: Object.values(errors[0].constraints)[0],
  //       data: null,
  //     };
  //   }

  //   return this.adminService.updateBanner(body.id, bannerDto);
  // }

  @Post('banner/update')
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: memoryStorage(), // temporary memory storage for S3
    }),
  )
  async updateBanner(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: any,
  ) {
    // Check if ID is provided
    if (!body.id) {
      return {
        statusCode: 400,
        status: 'failure',
        message: 'Banner ID is required',
        data: null,
      };
    }

    // Get existing banner
    const existingBanner = await this.adminService.getBannerById(body.id);
    if (!existingBanner) {
      return {
        statusCode: 404,
        status: 'failure',
        message: 'Banner not found',
        data: null,
      };
    }

    // Set image_size - use provided or existing or default
    // Safely extract image_size from Mongoose document
    let image_size: { height?: string; width?: string };
    if (body.image_size) {
      // Use provided image_size
      image_size = typeof body.image_size === 'string' 
        ? JSON.parse(body.image_size) 
        : body.image_size;
    } else if (existingBanner.image_size) {
      // Safely extract from Mongoose document (now plain object due to .lean())
      const existingSize = existingBanner.image_size as any;
      image_size = {
        height: existingSize?.height || '100%',
        width: existingSize?.width || '22%',
      };
    } else {
      // Use default
      image_size = { height: '100%', width: '22%' };
    }

    // Upload new banner images to S3 with resizing
    const newBannerImages: string[] = [];
    const bannerFiles = files.filter((f) => f.fieldname === 'banner_images');
    for (const file of bannerFiles) {
      // Resize image according to image_size
      const resizedBuffer = await this.resizeImage(file, image_size);

      // Create a new file object with resized buffer
      const resizedFile: Express.Multer.File = {
        ...file,
        buffer: resizedBuffer,
      };

      const uploaded = await this.s3Service.uploadFile(resizedFile);
      newBannerImages.push(uploaded.url); // full S3 URL
    }

    // Use new images if uploaded, otherwise keep existing ones
    const bannerImages =
      newBannerImages.length > 0 ? newBannerImages : existingBanner.image_urls;

    // Handle additional details
    let additional_details: any[] = [];
    if (body.additional_details) {
      additional_details =
        typeof body.additional_details === 'string'
          ? JSON.parse(body.additional_details)
          : body.additional_details;
    } else {
      additional_details = existingBanner.additional_details || [];
    }

    // Upload new images for additional_details (also resize them)
    additional_details = await Promise.all(
      additional_details.map(async (d, index) => {
        if (d.image) {
          const file = files.find((f) => f.fieldname === d.image);
          if (file) {
            // Resize detail images according to image_size
            const resizedBuffer = await this.resizeImage(file, image_size);
            const resizedFile: Express.Multer.File = {
              ...file,
              buffer: resizedBuffer,
            };
            const uploaded = await this.s3Service.uploadFile(resizedFile);
            d.image = uploaded.url; // full S3 URL
          } else if (
            typeof d.image === 'string' &&
            d.image.startsWith('http')
          ) {
            // Keep existing S3 URL if no new file
            d.image = d.image;
          } else {
            // Preserve existing image from banner
            const existingDetail = existingBanner.additional_details?.[index];
            d.image = existingDetail?.image || null;
          }
        }
        return d;
      }),
    );

    // Handle expireAt - default to null if not provided or empty
    const expireAt = body.expireAt
      ? typeof body.expireAt === 'string' && body.expireAt.trim() === ''
        ? null
        : body.expireAt
      : existingBanner.expireAt || null;

    // Handle status - use provided or existing or default
    const status = body.status || existingBanner.status || 'active';

    // Prepare DTO excluding ID
    const { id, ...updateData } = body;
    const bannerDto = plainToInstance(BannerDto, {
      ...updateData,
      image_urls: bannerImages,
      additional_details,
      image_size,
      status,
      expireAt,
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

    return this.adminService.updateBanner(body.id, bannerDto);
  }

  @Post('change-banner-status/:id')
  async changeBannerStatus(
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    const updatedBanner = await this.adminService.changeBannerStatus(
      id,
      status,
    );

    if (!updatedBanner) {
      return {
        success: false,
        message: 'Banner not found or status update failed',
      };
    }

    return {
      success: true,
      message: 'Banner status updated successfully',
      data: updatedBanner,
    };
  }
  //   Admin  Role and Permission Management    Start Here

  @Post('create-admin-team-member')
  async createAdminTeamMember(
    @Body() createAdminDto: CreateAdminDto,
    @Req() req: any,
  ) {
    return this.adminService.createAdminTeamMember(createAdminDto, req);
  }

  @Post('update-admin-team-member/:id')
  async UpdateAdminTeamMember(
    @Param('id') id: string,
    @Body() updateAdminDto: UpdateAdminDto,
  ) {
    return this.adminService.UpdateAdminTeamMember(id, updateAdminDto);
  }

  @Get('get-admin-team-members')
  async getAdminTeamMembers() {
    return this.adminService.getAdminTeamMembers();
  }

  @Get('edit-admin-team-member/:id')
  async editAdminTeamMember(@Param('id') id: string) {
    return this.adminService.editAdminTeamMember(id);
  }

  @Delete('delete-admin-team-member/:id')
  async deleteAdminTeamMember(@Param('id') id: string) {
    return this.adminService.deleteAdminTeamMember(id);
  }

  @Get('change-admin-team-member-status/:id')
  async changeAdminTeamMemberStatus(@Param('id') id: string) {
    return this.adminService.changeAdminTeamMemberStatus(id);
  }
}
