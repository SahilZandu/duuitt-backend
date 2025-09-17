import {
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Controller,
  Post,
  Body,
  Req,
  UploadedFiles,
} from '@nestjs/common';
import { DishItemsService } from './dish-items.service';
import { CreateDishItemDto } from './dto/create-dish-item.dto';
import { UpdateDishItemDto } from './dto/update-dish-item.dto';
import { _500_error, getObjectId } from 'src/common/utilities/500';
import { diskStorage } from 'multer';
import { existsSync, mkdirSync } from 'fs';
import { extname } from 'path';
import {
  FileFieldsInterceptor,
  FileInterceptor,
} from '@nestjs/platform-express';
import { S3Service } from 'src/aws-s3/s3.service';
import { memoryStorage } from 'multer';

@Controller('dish-item')
export class DishItemsController {
  constructor(
    private readonly menuItemsService: DishItemsService,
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
  //   @Body() createDishItemDto: CreateDishItemDto,
  // ) {
  //   try {
  //     createDishItemDto.image = file ? file.path : null;
  //     createDishItemDto.restaurant_id = getObjectId(
  //       createDishItemDto.restaurant_id,
  //     );
  //     createDishItemDto.dish_category_id = getObjectId(
  //       createDishItemDto.dish_category_id,
  //     );
  //     const data = await this.menuItemsService.create(createDishItemDto);
  //     // return {
  //     //   statusCode: 200,
  //     //   data: data,
  //     //   status: 'success',
  //     //   message: 'Dish item created successfully',
  //     // };
  //     return data;
  //   } catch (err) {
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
    @Body() createDishItemDto: CreateDishItemDto,
  ) {
    try {
      // Upload to S3 if file exists
      if (file) {
        const uploaded = await this.s3Service.uploadFile(file);
        createDishItemDto.image = uploaded.url; // full S3 URL
      } else {
        createDishItemDto.image = null;
      }

      createDishItemDto.restaurant_id = getObjectId(
        createDishItemDto.restaurant_id,
      );
      createDishItemDto.dish_category_id = getObjectId(
        createDishItemDto.dish_category_id,
      );

      const data = await this.menuItemsService.create(createDishItemDto);

      return {
        statusCode: 200,
        data,
        status: 'success',
        message: 'Dish item created successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }

  // @Post('/create-multiple')
  // @UseInterceptors(
  //   FileFieldsInterceptor([{ name: 'files', maxCount: 10 }], {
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
  // async createMultiple(
  //   @UploadedFiles() files,
  //   @Body() createDishItemDto: CreateDishItemDto[],
  //   @Req() req: any,
  // ) {
  //   try {
  //     // createDishItemDto.image= file?file.path:null;
  //     if (files && files.files) {
  //       files.map((item, index) => {
  //         createDishItemDto[index].image = item ? item.path : null;
  //       });
  //     }

  //     let data = await this.menuItemsService.createMultiple(createDishItemDto);
  //     return {
  //       statusCode: 200,
  //       data: data,
  //       status: 'success',
  //       message: 'Dish item created successfully',
  //     };
  //   } catch (err) {
  //     console.log(err);
  //     return _500_error;
  //   }
  // }
  @Post('/create-multiple')
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'files', maxCount: 10 }], {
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
  async createMultiple(
    @UploadedFiles() files,
    @Body() createDishItemDto: CreateDishItemDto[],
    @Req() req: any,
  ) {
    try {
      if (files && files.files) {
        // Upload each file to S3
        for (let i = 0; i < files.files.length; i++) {
          const file = files.files[i];
          const uploaded = await this.s3Service.uploadFile(file);
          createDishItemDto[i].image = uploaded.url; // full S3 URL
        }
      }

      // Convert IDs to ObjectId if needed
      createDishItemDto = createDishItemDto.map((item) => ({
        ...item,
        restaurant_id: getObjectId(item.restaurant_id),
        dish_category_id: getObjectId(item.dish_category_id),
      }));

      const data =
        await this.menuItemsService.createMultiple(createDishItemDto);

      return {
        statusCode: 200,
        data,
        status: 'success',
        message: 'Dish items created successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }

  @Post('/all')
  async findAll(@Body() body: { restaurant_id: any }) {
    try {
      if (!body.restaurant_id) {
        return {
          statusCode: 400,
          status: 'suceess',
          data: null,
          message: 'Restaurant id is required',
        };
      }
      const data = await this.menuItemsService.findAll(body.restaurant_id);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        Message: 'Dish Items fetched succssfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/get')
  async findOne(@Body() body: any) {
    if (!body.product_id) {
      return {
        statusCode: 400,
        status: 'success',
        data: null,
        message: 'Product id is required',
      };
    }
    const data = await this.menuItemsService.findOne(body.dish_item_id);
    return {
      statusCode: 200,
      status: 'success',
      data: data,
      message: 'Product fetched successfully',
    };
  }

  @Post('update')
  async update(@Body() updateDishItemDto: UpdateDishItemDto) {
    try {
      if (
        !updateDishItemDto.restaurant_id ||
        !updateDishItemDto.dish_category_id
      ) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Restaurant Id/ Dish Id is required',
        };
      }
      const data = await this.menuItemsService.update(updateDishItemDto);
      // return {
      //   statusCode: 200,
      //   status: 'success',
      //   data: data,
      //   message: 'Product updated successfully',
      // };
      return data;
    } catch (err) {
      _500_error.data = err;
      return _500_error;
    }
  }
  @Post('/delete')
  async remove(@Body() body: { dish_item_id: string }, @Req() req: any) {
    try {
      const data = await this.menuItemsService.remove(
        body.dish_item_id,
        req.user.restaurant_id,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        messsage: 'Menu item deleted successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
}
