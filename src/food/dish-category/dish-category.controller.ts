import {
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  BadRequestException,
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
} from '@nestjs/common';
import { DishCategoryService } from './dish-category.service';
import { CreateDishCategoryDto } from './dto/create-dish-category.dto';
import { UpdateDishCategoryDto } from './dto/update-dish-category.dto';
import { _500_error, getObjectId } from 'src/common/utilities/500';
import { diskStorage } from 'multer';
import { existsSync, mkdirSync } from 'fs';
import { extname } from 'path';
import { FileInterceptor } from '@nestjs/platform-express';
import { S3Service } from 'src/aws-s3/s3.service';
import { memoryStorage } from 'multer';
@Controller('dish-category')
export class DishCategoryController {
  constructor(
    private readonly dishcategoryService: DishCategoryService,
    private readonly s3Service: S3Service,
  ) {}

  // @Post()
  // @UseInterceptors(
  //   FileInterceptor('image', {
  //     storage: diskStorage({
  //       destination: (req: any, file, callback) => {
  //         const uploadPath = './public/uploads/dish-category';
  //         if (!existsSync(uploadPath)) {
  //           mkdirSync(uploadPath, { recursive: true });
  //         }

  //         callback(null, uploadPath);
  //       },
  //       filename: (req, file, callback) => {
  //         const uniqueSuffix =
  //           Date.now() + '-' + Math.round(Math.random() * 1e9);
  //         const ext = extname(file.originalname);
  //         const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
  //         callback(null, filename);
  //       },
  //     }),
  //     fileFilter: (req, file, callback) => {
  //       if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
  //         return callback(
  //           new BadRequestException('Only image files are allowed!'),
  //           false,
  //         );
  //       }
  //       callback(null, true);
  //     },
  //     limits: { fileSize: 5 * 1024 * 1024 }, // 5MB file size limit
  //   }),
  // )
  // async create(
  //   @UploadedFile() file: Express.Multer.File,
  //   @Body() createMenuGroupDto: CreateDishCategoryDto,
  //   @Req() req: any,
  // ) {
  //   try {
  //     createMenuGroupDto.image = file ? file.path : null;
  //     let data = await this.dishcategoryService.create(createMenuGroupDto);
  //     if (data == 'ALREADY_EXIST') {
  //       return {
  //         statusCode: 422,
  //         data: null,
  //         message: 'Dish category already exist',
  //         status: 'success',
  //       };
  //     }
  //     return {
  //       statusCode: 200,
  //       data: data,
  //       message: 'Dish category created successfully',
  //       status: 'success',
  //     };
  //   } catch (err) {
  //     console.log(err);
  //     return _500_error;
  //   }
  // }
  @Post()
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(), // temporary memory storage
      fileFilter: (req, file, callback) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
          return callback(
            new BadRequestException('Only image files are allowed!'),
            false,
          );
        }
        callback(null, true);
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    }),
  )
  async create(
    @UploadedFile() file: Express.Multer.File,
    @Body() createMenuGroupDto: CreateDishCategoryDto,
    @Req() req: any,
  ) {
    try {
      // Upload to S3 if file exists
      if (file) {
        const uploaded = await this.s3Service.uploadFile(file);
        createMenuGroupDto.image = uploaded.url; // store full S3 URL
      } else {
        createMenuGroupDto.image = null;
      }

      let data = await this.dishcategoryService.create(createMenuGroupDto);

      if (data === 'ALREADY_EXIST') {
        return {
          statusCode: 422,
          data: null,
          message: 'Dish category already exists',
          status: 'success',
        };
      }

      return {
        statusCode: 200,
        data,
        message: 'Dish category created successfully',
        status: 'success',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }

  @Get('all')
  async findAll(@Body() body: any, @Req() req: any) {
    try {
      let data = await this.dishcategoryService.findAll();
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'All Categories fetched',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Post('/get')
  async findOne(@Body() body: any, @Req() req: any) {
    try {
      let data = await this.dishcategoryService.findOne(body.dish_category_id);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Menu group fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  // @Post('update')
  // @UseInterceptors(
  //   FileInterceptor('image', {
  //     storage: diskStorage({
  //       destination: (req: any, file, callback) => {
  //         const uploadPath = './public/uploads/dish-category';
  //         if (!existsSync(uploadPath)) {
  //           mkdirSync(uploadPath, { recursive: true });
  //         }

  //         callback(null, uploadPath);
  //       },
  //       filename: (req, file, callback) => {
  //         const uniqueSuffix =
  //           Date.now() + '-' + Math.round(Math.random() * 1e9);
  //         const ext = extname(file.originalname);
  //         const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
  //         callback(null, filename);
  //       },
  //     }),
  //     fileFilter: (req, file, callback) => {
  //       if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
  //         return callback(
  //           new BadRequestException('Only image files are allowed!'),
  //           false,
  //         );
  //       }
  //       callback(null, true);
  //     },
  //     limits: { fileSize: 5 * 1024 * 1024 }, // 5MB file size limit
  //   }),
  // )
  // async update(
  //   @UploadedFile() file: Express.Multer.File,
  //   @Body() updateMenuGroupDto: UpdateDishCategoryDto,
  //   @Req() req: any,
  // ) {
  //   try {
  //     updateMenuGroupDto.image = file ? file.path : null;
  //     let data = await this.dishcategoryService.update(updateMenuGroupDto);
  //     return {
  //       statusCode: data ? 200 : 422,
  //       status: 'success',
  //       data: data ? data : null,
  //       message: data
  //         ? 'Dish category updated successfully'
  //         : 'Dish category not found',
  //     };
  //   } catch (err) {
  //     return _500_error;
  //   }
  // }
  @Post('update')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(), // temporary memory storage
      fileFilter: (req, file, callback) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
          return callback(
            new BadRequestException('Only image files are allowed!'),
            false,
          );
        }
        callback(null, true);
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    }),
  )
  async update(
    @UploadedFile() file: Express.Multer.File,
    @Body() updateMenuGroupDto: UpdateDishCategoryDto,
    @Req() req: any,
  ) {
    try {
      // Upload to S3 if new file is provided
      if (file) {
        const uploaded = await this.s3Service.uploadFile(file);
        updateMenuGroupDto.image = uploaded.url; // full S3 URL
      } else {
        // Keep existing image if no new file uploaded
        updateMenuGroupDto.image = updateMenuGroupDto.image || null;
      }

      let data = await this.dishcategoryService.update(updateMenuGroupDto);

      return {
        statusCode: data ? 200 : 422,
        status: 'success',
        data: data || null,
        message: data
          ? 'Dish category updated successfully'
          : 'Dish category not found',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }

  @Post('/delete')
  async remove(
    @Body() body: { dish_category_id: string; restaurant_id: any },
    @Req() req: any,
  ) {
    try {
      let data = await this.dishcategoryService.remove(body.dish_category_id);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        messsage: 'Dish category deleted successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
}
