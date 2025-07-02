import {
  UploadedFiles,
  UploadedFile,
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  UseInterceptors,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { RestaurantService } from './restaurant.service';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { DefaultRestaurantDto } from './dto/default-restaurant.dto';
import { _500_error } from 'src/common/utilities/500';
import {
  FileInterceptor,
  FileFieldsInterceptor,
} from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import fs, { existsSync, mkdirSync } from 'fs';
import { extname } from 'path';
import { Prop } from '@nestjs/mongoose';
import { Public } from 'src/common/decorators/public.decorator';
@Controller('restaurant')
export class RestaurantController {
  constructor(private readonly restaurantService: RestaurantService) {}

  @Post()
  async create(
    @Body() createRestaurantDto: CreateRestaurantDto,
    @Req() req: any,
  ) {
    try {
      const data = await this.restaurantService.create(
        createRestaurantDto,
        req.user.id,
      );
      if (data == 'ALREADY_EXIST') {
        return {
          statusCode: 400,
          data: data,
          status: 'success',
          message: 'Name/phone/email already exists',
        };
      }
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Restaurant registered successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }

  @Post('update-online-status')
  async updateOnline(@Req() request: any, @Body() body: any) {
    if (!body.restaurant_id) {
      return {
        statusCode: 400,
        message: 'Restaurant id is required',
        data: null,
        status: 'success',
      };
    }
    let user_id = null;
    if (body.vendor_id) {
      //work for admin
      user_id = body.vendor_id;
    } else {
      user_id = request.user.id;
    }
    if (typeof body.is_online == 'boolean') {
      try {
        const data = await this.restaurantService.updateRestaurantOnlineStatus(
          user_id,
          body,
        );
        return {
          statusCode: 200,
          status: 'success',
          data: data ? data[0] : null,
          message: 'Restarant online status updated',
        };
      } catch (err) {
        return _500_error;
      }
    } else {
      return {
        statusCode: 400,
        message: 'Restaurant online status is required',
        data: null,
        status: 'success',
      };
    }
  }

  @Post('/all')
  async findAll(@Body() body: any, @Req() req: any) {
    try {
      console.log(body, 'fdsafsdfaf');
      let data = await this.restaurantService.findAll(
        body,
        req.user.id,
        req.user.user_type,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Restaurants fetched successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }

  @Post('/get')
  async findOne(@Body() body: { restaurant_id: any }) {
    try {
      let data = await this.restaurantService.findOne(body.restaurant_id);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Record fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Patch(':id')
  update1(
    @Param('id') id: string,
    @Body() updateRestaurantDto: UpdateRestaurantDto,
  ) {}

  // @Post('update')
  // @UseInterceptors(
  //   FileFieldsInterceptor(
  //     [
  //       { name: 'files', maxCount: 10 },
  //       { name: 'banner', maxCount: 1 },
  //     ],
  //     {
  //       storage: diskStorage({
  //         destination: (req: any, file, callback) => {
  //           const uploadPath =
  //             './public/uploads/restaurants/' + req.user.id + '/assets';

  //           if (!existsSync(uploadPath)) {
  //             mkdirSync(uploadPath, { recursive: true });
  //           }

  //           callback(null, uploadPath);
  //         },
  //         filename: (req, file, callback) => {
  //           const uniqueSuffix =
  //             Date.now() + '-' + Math.round(Math.random() * 1e9);
  //           const ext = extname(file.originalname);
  //           const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
  //           callback(null, filename);
  //         },
  //       }),
  //       fileFilter: (req, file, callback) => {
  //         if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
  //           return callback(
  //             new BadRequestException('Only image files are allowed!'),
  //             false,
  //           );
  //         }
  //         callback(null, true);
  //       },
  //       limits: { fileSize: 5 * 1024 * 1024 }, // 5MB file size limit
  //     },
  //   ),
  // )
  // async update(
  //   @UploadedFiles() files,
  //   @UploadedFile() banner: Express.Multer.File,
  //   @Body() updateRestaurantDto: UpdateRestaurantDto,
  //   @Req() req: any,
  // ) {
  //   try {
  //     if (files && files.files) {
  //       files.files.forEach((file) => {
  //         updateRestaurantDto.assets.push(file.path);
  //       });
  //     }
  //     if (files && files.banner && files.banner.length > 0) {
  //       const bannerFile = files.banner[0]; // Get the first banner file
  //       updateRestaurantDto.banner = bannerFile.path; // Assuming you have a field for the banner path
  //     }
  //     if (banner) {
  //       const bannerFile = banner; // Get the first banner file
  //       updateRestaurantDto.banner = bannerFile.path; // Assuming you have a field for the banner path
  //     }
  //     let user_id = null;
  //     if (req.body.vendor_id) {
  //       user_id = req.body.vendor_id;
  //     } else {
  //       user_id = req.user.id;
  //     }
  //     const data = await this.restaurantService.update(
  //       updateRestaurantDto,
  //       user_id,
  //     );
  //     if (data == 'ALREADY_EXIST') {
  //       if (files && files.files) {
  //         files.files.forEach((file) => {
  //           fs.unlink(file.path, (err) => {});
  //         });
  //       }
  //       if (files && files.banner) {
  //         fs.unlink(files.banner[0].path, (err) => {});
  //       }
  //       return {
  //         statusCode: 400,
  //         data: data,
  //         status: 'success',
  //         message: 'Name/phone/email already exists',
  //       };
  //     }
  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       message: 'Restaurant profile updated successfully',
  //       data: data,
  //     };
  //   } catch (err) {
  //     console.log(err);
  //     if (files && files.files) {
  //       files.files.forEach((file) => {
  //         fs.unlink(file.path, (err) => {});
  //       });
  //     }
  //     if (banner) {
  //       fs.unlink(banner.path, (err) => {});
  //     }
  //     return {
  //       status: 'faliure',
  //       data: err,
  //       statusCode: 500,
  //       message: 'Something went wrong',
  //     };
  //     return _500_error;
  //   }
  // }
  @Post('update')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'files', maxCount: 10 },
        { name: 'banner', maxCount: 1 },
        { name: 'add', maxCount: 1 }, // ✅ Handle 'add' image upload
      ],
      {
        storage: diskStorage({
          destination: (req: any, file, callback) => {
            const uploadPath =
              './public/uploads/restaurants/' + req.user.id + '/assets';

            if (!existsSync(uploadPath)) {
              mkdirSync(uploadPath, { recursive: true }); // ✅ Create upload folder if not exists
            }

            callback(null, uploadPath);
          },
          filename: (req, file, callback) => {
            const uniqueSuffix =
              Date.now() + '-' + Math.round(Math.random() * 1e9);
            const ext = extname(file.originalname);
            const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
            callback(null, filename); // ✅ Generate unique file name
          },
        }),
        fileFilter: (req, file, callback) => {
          // ✅ Allow only specific image types
          if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
            return callback(
              new BadRequestException('Only image files are allowed!'),
              false,
            );
          }
          callback(null, true);
        },
        limits: { fileSize: 5 * 1024 * 1024 }, // ✅ Max 5MB
      },
    ),
  )
  async update(
    @UploadedFiles() files,
    @UploadedFile() banner: Express.Multer.File,
    @Body() updateRestaurantDto: UpdateRestaurantDto,
    @Req() req: any,
  ) {
    try {
      // ✅ Initialize assets array if not already present
      if (!updateRestaurantDto.assets) {
        updateRestaurantDto.assets = [];
      }

      // ✅ Handle multiple 'files' uploads
      if (files?.files) {
        files.files.forEach((file) => {
          updateRestaurantDto.assets.push(file.path);
        });
      }

      // ✅ Handle 'add' image upload and store it in assets
      if (files?.add && files.add.length > 0) {
        const addFile = files.add[0];
        updateRestaurantDto.assets.push(addFile.path);
      }

      // ✅ Handle 'banner' image upload
      if (files?.banner && files.banner.length > 0) {
        const bannerFile = files.banner[0];
        updateRestaurantDto.banner = bannerFile.path;
      }

      // ✅ Handle fallback banner field
      if (banner) {
        updateRestaurantDto.banner = banner.path;
      }

      // ✅ Determine user ID (admin or vendor)
      let user_id = req.body.vendor_id || req.user.id;

      // ✅ Update restaurant
      const data = await this.restaurantService.update(
        updateRestaurantDto,
        user_id,
      );

      // ✅ Handle duplicate entry case
      if (data === 'ALREADY_EXIST') {
        // Cleanup uploaded files
        if (files?.files) {
          files.files.forEach((file) => {
            fs.unlink(file.path, () => {});
          });
        }
        if (files?.add) {
          fs.unlink(files.add[0].path, () => {});
        }
        if (files?.banner) {
          fs.unlink(files.banner[0].path, () => {});
        }

        return {
          statusCode: 400,
          data: data,
          status: 'success',
          message: 'Name/phone/email already exists',
        };
      }

      // ✅ Success response
      return {
        statusCode: 200,
        status: 'success',
        message: 'Restaurant profile updated successfully',
        data: data,
      };
    } catch (err) {
      console.log(err);

      // ✅ Cleanup files in case of error
      if (files?.files) {
        files.files.forEach((file) => {
          fs.unlink(file.path, () => {});
        });
      }
      if (files?.add) {
        fs.unlink(files.add[0].path, () => {});
      }
      if (banner) {
        fs.unlink(banner.path, () => {});
      }

      return {
        status: 'faliure',
        data: err,
        statusCode: 500,
        message: 'Something went wrong',
      };
    }
  }

  //
  @Post('add-restaurant-timings')
  async addRestaurantTimings(
    @Body() updateRestaurantDto: UpdateRestaurantDto,
    @Req() req: any,
  ) {
    try {
      if (!updateRestaurantDto.timings || !updateRestaurantDto.vendor_id) {
        return {
          statusCode: 400,
          status: 'failure',
          data: null,
          message: 'Restaurant timings required',
        };
      }

      const vendor_id = updateRestaurantDto.vendor_id;
      const data = await this.restaurantService.addRestaurantTimings(
        updateRestaurantDto.restaurant_id,
        updateRestaurantDto.timings,
        vendor_id,
      );

      if (data === 'OVERLAP_FOUND') {
        return {
          statusCode: 422,
          status: 'failure',
          data: null,
          message: 'Restaurant timings overlapped',
        };
      }

      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Restaurant updated successfully',
      };
    } catch (err) {
      return {
        statusCode: 500,
        status: 'failure',
        data: err,
        message: 'Something went wrong',
      };
    }
  }

  @Delete(':id')
  softDelete(@Param('id') id: string) {
    return this.restaurantService.remove(+id);
  }

  // @Post('/update-restaurant-timings')
  // async updateRestaurantTimings(
  //   @Body()
  //   body: {
  //     restaurant_id: string;
  //     is_all_day: boolean;
  //     day_of_week: number;
  //     index: number;
  //     item: { is_edit_delete: boolean; open_times: string; close_time: string };
  //   },
  //   @Req() req: any,
  // ) {
  //   try {
  //     const data = await this.restaurantService.updateRestaurantTimings(
  //       body.restaurant_id,
  //       body,
  //       req.user.id,
  //     );
  //     if (data == 'OVERLAP_FOUND') {
  //       return {
  //         sttausCode: 400,
  //         status: 'success',
  //         data: null,
  //         message: 'Restaurant timings overlaped',
  //       };
  //     }
  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       data: data,
  //       message: 'Record updated successfully',
  //     };
  //   } catch (err) {
  //     console.log(err);
  //     return _500_error;
  //   }
  // }

  @Post('/update-restaurant-timings')
  async updateTiming(
    @Body()
    body: {
      restaurant_id: string;
      timing_id: string;
      open_times: string;
      close_time: string;
    },
    @Req() req: any,
  ) {
    try {
      // Assume vendorId from req.user.id (or pass it in body if needed)
      const vendorId = req.user.id;

      const data = await this.restaurantService.updateTiming(
        body.restaurant_id,
        body.timing_id,
        body.open_times,
        body.close_time,
        vendorId,
      );

      if (!data) {
        return {
          statusCode: 404,
          status: 'error',
          message: 'Timing not found',
          data: null,
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        message: 'Timing updated successfully',
        data: data, // includes vendor and embedded restaurant details
      };
    } catch (error) {
      console.error(error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Internal server error',
        data: null,
      };
    }
  }

  @Post('/update-online-status-of-specified-day')
  async updateOnlineStatusOfSpecifiedDay(
    @Body() body: { restaurant_id: any; status: boolean; day: any },
    @Req() req: any,
  ) {
    try {
      let data = await this.restaurantService.updateOnlineStatusOfSpecifiedDay(
        body,
        req.user.id,
      );
      return {
        statusCode: 200,
        data: data ? data[0] : null,
        status: 'success',
        message: 'Day online status updated',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/delete-restaurant-timings')
  async deleteRestaurantTimings(@Body() body: any, @Req() req: any) {
    try {
      const data = await this.restaurantService.deleteRestaurantTimings(
        body,
        req.user.id,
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

  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'files', maxCount: 10 }], {
      storage: diskStorage({
        destination: (req: any, file, callback) => {
          const uploadPath =
            './public/uploads/restaurants/' + req.user.id + '/extras';

          if (!existsSync(uploadPath)) {
            mkdirSync(uploadPath, { recursive: true });
          }

          callback(null, uploadPath);
        },
        filename: (req, file, callback) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
          callback(null, filename);
        },
      }),
      fileFilter: (req, file, callback) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
          return callback(
            new BadRequestException('Only image files are allowed!'),
            false,
          );
        }
        callback(null, true);
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB file size limit
    }),
  )
  @Post('extra-assets')
  async addExtraAssets(
    @UploadedFiles() files,
    @Body() updateRestaurantDto: UpdateRestaurantDto,
    @Req() req: any,
  ) {
    try {
      if (!Array.isArray(updateRestaurantDto.extras)) {
        updateRestaurantDto.extras = [];
      }
      if (files && files.files) {
        files.files.forEach((file) => {
          updateRestaurantDto.extras.push(file.path);
        });
      }

      let data = await this.restaurantService.addExtraAssets(
        updateRestaurantDto,
        req.user.id,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        messasge: 'Assets uploaded successfully',
      };
    } catch (err) {
      if (files && files.files) {
        files.files.forEach((file) => {
          fs.unlink(file.path, (err) => {});
        });
      }
      return _500_error;
    }
  }
  @Post('customer-like-dislike')
  async CustomerLikeDislikeRestaurant(@Body() body: any, @Req() req: any) {
    try {
      if (!body.restaurant_id) {
        return {
          statusCode: 400,
          data: null,
          status: 'success',
          message: 'Restaurant id is required',
        };
      }
      let data = await this.restaurantService.customerLikeDislikeCustomer(
        body.restaurant_id,
        body.is_like,
        req.user.id,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: '',
      };
    } catch (err) {
      return _500_error;
    }
  }
  // @Post('/restaurant-list-for-dish-category')
  // async itemList(@Body() body: any, @Req() req: any) {
  //   try {
  //     if (!body.dish_name) {
  //       return {
  //         statusCode: 400,
  //         status: 'success',
  //         data: null,
  //         message: 'Dish name is required',
  //       };
  //     }
  //     let data = await this.restaurantService.itemList(body, req.user.id);
  //     return {
  //       statusCode: 200,
  //       data: data,
  //       status: 'success',
  //       message: 'Restaurant fetched successfully',
  //     };
  //   } catch (err) {
  //     console.log(err);
  //     return _500_error;
  //   }
  // }

  @Post('/restaurant-list-for-dish-category')
  async itemList(@Body() body: any, @Req() req: any) {
    try {
      if (!body.dish_name || !body.latitude || !body.longitude) {
        return {
          statusCode: 400,
          status: 'fail',
          data: null,
          message: 'Dish name, latitude, and longitude are required',
        };
      }

      const data = await this.restaurantService.itemList(body, req.user.id);

      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Restaurants fetched successfully',
      };
    } catch (err) {
      console.error(err);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Something went wrong',
        data: null,
      };
    }
  }
  @Post('/menu-item-under-menu-group')
  async MenuItemsUnderGroup(@Body() body: any) {
    if (!body.restaurant_id) {
      return {
        statusCode: 400,
        status: 'success',
        data: null,
        message: 'Restaurant id is required',
      };
    }
    try {
      let data = await this.restaurantService.menuItemsUnderGroup(
        body.restaurant_id,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Menu group items fetched',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Get('liked-by-customer')
  async CustomerLikedRestaurant(@Body() body: any, @Req() req: any) {
    try {
      let data = await this.restaurantService.customerLikedRestaurants(
        req.user.id,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Restaurant list fetched',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Post('latest-order')
  async latestOrder(@Body() body: any) {
    try {
      const data = await this.restaurantService.getLatestRestaurantOrders(
        body.restaurant_id,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Latest restaurant orders fetched',
      };
    } catch (err) {
      console.error('Error fetching latest restaurant orders:', err);
      return _500_error;
    }
  }

  @Post('delete-restaurant-asset')
  async deleteRestaurantAsset(
    @Body() body: { restaurantId: string; index: number },
  ) {
    try {
      console.log('Incoming body:', body);
      const result = await this.restaurantService.deleteRestaurantAsset(
        body.restaurantId,
        body.index,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: result, // full restaurant details after deletion
        message: 'Asset deleted successfully',
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        // This error is already structured as you threw in the service
        return {
          statusCode: 404,
          status: 'error',
          message: error.message || 'Asset not found',
          data: null,
        };
      }
      // Handle other errors as internal server error
      return {
        statusCode: 500,
        status: 'error',
        message: error.message || 'Internal server error',
        data: null,
      };
    }
  }
}
