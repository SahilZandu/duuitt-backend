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
import { FoodItemService } from './food-item.service';
import { CreateFoodItemDto } from './dto/create-food-item.dto';
import { UpdateFoodItemDto } from './dto/update-food-item.dto';
import { CreateDishItemDto } from '../dish-items/dto/create-dish-item.dto';
import { UpdateDishItemDto } from '../dish-items/dto/update-dish-item.dto';
import { Public } from 'src/common/decorators/public.decorator';
import { _500_error } from 'src/common/utilities/500';
import {
  FileInterceptor,
  FileFieldsInterceptor,
} from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { existsSync, mkdirSync } from 'fs';
import { extname } from 'path';
import { S3Service } from 'src/aws-s3/s3.service';
import { memoryStorage } from 'multer';

@Controller('food-item')
export class FoodItemController {
  constructor(
    private readonly foodItemService: FoodItemService,
    private readonly s3Service: S3Service,
  ) {}
  // @Post()
  // @UseInterceptors(
  //   FileInterceptor('image', {
  //     storage: diskStorage({
  //       destination: (req: any, file, callback) => {
  //         const uploadPath =
  //           './public/uploads/vendor/' + req.user.id + '/food-item';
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
  //   @Body() updateDishItemDto: CreateDishItemDto,
  // ) {
  //   try {
  //     updateDishItemDto.image = file ? file.path : null;
  //     // if(!file || !file.path){
  //     //    return {
  //     //     statusCode:400,
  //     //     status:"success",
  //     //     data:null,
  //     //     message:"Food item image is required"
  //     //    }
  //     // }
  //     const data = await this.foodItemService.create(updateDishItemDto);
  //     if (data?.status === 'ALREADY_EXIST') {
  //       return {
  //         statusCode: 409, // ✅ HTTP Conflict
  //         status: 'error',
  //         data: { name: data.item.name },
  //         message: `Product "${data.item.name}" already exists. Please update the existing item instead of creating a new one.`,
  //       };
  //     }

  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       data: data,
  //       message: 'Product created successfully',
  //     };
  //   } catch (err) {
  //     console.log(err);
  //     return {
  //       statusCode: 500,
  //       data: err,
  //       status: 'faliure',
  //       message: 'erro',
  //     };
  //     return _500_error;
  //   }
  // }

  @Post()
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(), // store in memory temporarily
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
    @Body() createDishItemDto: CreateDishItemDto,
    @Req() req: any,
  ) {
    try {
      if (!file) {
        return {
          statusCode: 400,
          status: 'error',
          data: null,
          message: 'Food item image is required',
        };
      }

      // Upload file to S3
      const uploaded = await this.s3Service.uploadFile(file);
      createDishItemDto.image = uploaded.url; // full S3 URL

      const data = await this.foodItemService.create(createDishItemDto);

      if (data?.status === 'ALREADY_EXIST') {
        return {
          statusCode: 409, // HTTP Conflict
          status: 'error',
          data: { name: data.item.name },
          message: `Product "${data.item.name}" already exists. Please update the existing item instead of creating a new one.`,
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Product created successfully',
      };
    } catch (err) {
      console.log(err);
      return {
        statusCode: 500,
        data: err,
        status: 'failure',
        message: 'Something went wrong',
      };
    }
  }

  @Post('/all')
  async findAll(@Body() body: { restaurant_id: any }) {
    try {
      let data = await this.foodItemService.findAll(body.restaurant_id);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Food item list fected successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Post('/get')
  async findOne(@Body() body: { restaurant_id: any; dish_item_id: any }) {
    try {
      let data = await this.foodItemService.findOne(
        body.restaurant_id,
        body.dish_item_id,
      );
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        messasge: 'Record fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  // @Post('/update')
  // @UseInterceptors(
  //   FileInterceptor('image', {
  //     storage: diskStorage({
  //       destination: (req: any, file, callback) => {
  //         const uploadPath =
  //           './public/uploads/vendor/' + req.user.id + '/food-item';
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
  //   @Body() updateDishItemDto: UpdateDishItemDto,
  // ) {
  //   try {
  //     updateDishItemDto.image = file ? file.path : updateDishItemDto.image;
  //     let data = await this.foodItemService.update(updateDishItemDto);
  //     if (data == 'ALREADY_EXIST') {
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         status: 'success',
  //         message: 'Dish already exist in this category',
  //       };
  //     }
  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       data: data,
  //       message: '',
  //     };
  //   } catch (err) {
  //     console.log(err);
  //     _500_error.data = err;
  //     return _500_error;
  //   }
  // }

  @Post('/update')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(), // store in memory temporarily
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
    @Body() updateDishItemDto: UpdateDishItemDto,
  ) {
    try {
      // Upload new image to S3 if provided
      if (file) {
        const uploaded = await this.s3Service.uploadFile(file);
        updateDishItemDto.image = uploaded.url; // full S3 URL
      }

      let data = await this.foodItemService.update(updateDishItemDto);

      if (data === 'ALREADY_EXIST') {
        return {
          statusCode: 400,
          status: 'error',
          data: null,
          message: 'Dish already exists in this category',
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Dish updated successfully',
      };
    } catch (err) {
      console.log(err);
      return {
        statusCode: 500,
        status: 'failure',
        data: err,
        message: 'Something went wrong',
      };
    }
  }

  @Post('/delete')
  async remove(@Body() body: { restaurant_id: any; dish_item_id: any }) {
    try {
      if (!body.restaurant_id && !body.dish_item_id) {
        return {
          statusCode: 400,
          data: null,
          status: 'success',
          message: 'Restaurant id and food item id is required',
        };
      }
      let data = await this.foodItemService.remove(body);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Dish deleted succesfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/update/in-stock')
  async updateInStock(
    @Body() body: { restaurant_id: any; food_item_id: any; in_stock: boolean },
  ) {
    try {
      let data = await this.foodItemService.updateInStock(body);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Food item in stock status updated',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Post('/of-menu-group-list')
  async FoodItemsOfMenuGroupList(@Body() body: any) {
    try {
      if (!body.restaurant_id) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Restaurant Id is required',
        };
      }
      let data = await this.foodItemService.foodItemsOfMenuGroupList(
        body.restaurant_id,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        Message: 'Food items fetched successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }

  @Post('/complete-your-meal-items')
  async completeYourMealItems(@Body() body: any) {
    try {
      if (!body.restaurant_id) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Restaurant id is required',
        };
      }
      let data = await this.foodItemService.completeYourMealItems(
        body.restaurant_id,
      );
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Item fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
}
