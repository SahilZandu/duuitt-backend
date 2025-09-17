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
  Query,
  InternalServerErrorException,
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
import fs, { existsSync, mkdirSync, unlinkSync } from 'fs';
import { extname } from 'path';
import { Prop } from '@nestjs/mongoose';
import { Public } from 'src/common/decorators/public.decorator';
import { S3Service } from 'src/aws-s3/s3.service';
import { memoryStorage } from 'multer';
@Controller('restaurant')
export class RestaurantController {
  constructor(
    private readonly restaurantService: RestaurantService,
    private readonly s3Service: S3Service,
  ) {}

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
      // ✅ Admin use-case
      user_id = body.vendor_id;
      console.log(`🔧 Admin override: using vendor_id from body => ${user_id}`);
    } else {
      if (request.user.user_type === 'vendor') {
        // ✅ Vendor use-case
        user_id = request.user.id;
        console.log(`👤 Vendor user: using own id => ${user_id}`);
      } else {
        // ✅ Team member (manager etc.) use-case
        const teamId = request.user.id;
        const team = await this.restaurantService.getTeamMemberById(teamId);
        if (!team || !team.vendor_id) {
          console.log(
            `❌ Team member not found or no vendor_id associated with team member ${teamId}`,
          );
        }
        user_id = team.vendor_id;
        console.log(
          `👥 Team member (${request.user.user_type}) resolved to vendor_id => ${user_id}`,
        );
      }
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

  // @Post('update')
  // @UseInterceptors(
  //   FileFieldsInterceptor(
  //     [
  //       { name: 'files', maxCount: 10 },
  //       { name: 'banner', maxCount: 1 },
  //       { name: 'add', maxCount: 1 },
  //     ],
  //     {
  //       storage: diskStorage({
  //         destination: (req: any, file, callback) => {
  //           const userId = req.user?.id || req.body?.vendor_id;
  //           const uploadPath = `./public/uploads/restaurants/${userId}/assets`;
  //           if (!existsSync(uploadPath)) {
  //             mkdirSync(uploadPath, { recursive: true });
  //           }
  //           callback(null, uploadPath);
  //         },
  //         filename: (req, file, callback) => {
  //           const uniqueSuffix =
  //             Date.now() + '-' + Math.round(Math.random() * 1e9);
  //           const ext = extname(file.originalname);
  //           callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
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
  //       limits: { fileSize: 5 * 1024 * 1024 },
  //     },
  //   ),
  // )
  // async update(
  //   @UploadedFiles()
  //   files: {
  //     files?: Express.Multer.File[];
  //     banner?: Express.Multer.File[];
  //     add?: Express.Multer.File[];
  //   },
  //   @Body() updateRestaurantDto: UpdateRestaurantDto,
  //   @Req() req: Request & { user?: { id: string; user_type: string } },
  // ) {
  //   try {
  //     const restaurantId = updateRestaurantDto.restaurant_id;
  //     let user_id: string;
  //     let teamId: string;
  //     let getTeamVendorData = null;

  //     if (req.user?.user_type === 'vendor') {
  //       // ✅ Vendor case
  //       user_id = req.user.id;
  //       console.log(`👤 Vendor user: using own id => ${user_id}`);
  //     } else if (req.user?.user_type === 'admin') {
  //       // ✅ Admin case - take everything from JWT payload
  //       user_id = req.user.id;
  //       console.log(`👑 Admin user: using payload id => ${user_id}`);
  //     } else {
  //       // ✅ Team member case
  //       teamId = req.user?.id;
  //       getTeamVendorData =
  //         await this.restaurantService.getTeamMemberById(teamId);
  //       user_id = getTeamVendorData.vendor_id;
  //       console.log(`👥 Team member: vendor_id => ${user_id}`);
  //     }

  //     const existing = await this.restaurantService.getById(restaurantId);
  //     let currentAssets = Array.isArray(existing?.assets)
  //       ? existing.assets
  //       : [];

  //     if (files?.files?.length) {
  //       files.files.forEach((file) => {
  //         currentAssets.push(file.path);
  //       });
  //     }

  //     if (files?.add?.length) {
  //       currentAssets.push(files.add[0].path);
  //     }

  //     updateRestaurantDto.assets = currentAssets;

  //     if (files?.banner?.length) {
  //       updateRestaurantDto.banner = files.banner[0].path;
  //     }

  //     const result = await this.restaurantService.update(
  //       updateRestaurantDto,
  //       user_id,
  //       req.user?.user_type,
  //     );

  //     if (result === 'ALREADY_EXIST') {
  //       [
  //         ...(files?.files || []),
  //         ...(files?.banner || []),
  //         ...(files?.add || []),
  //       ].forEach((f) => f?.path && existsSync(f.path) && unlinkSync(f.path));

  //       return {
  //         statusCode: 400,
  //         status: 'fail',
  //         message: 'Name, phone, or email already exists',
  //       };
  //     }
  //     if (result?.statusFlag === 'REQUEST_CREATED_FOR_APPROVAL') {
  //       return {
  //         statusCode: 200,
  //         status: 'success',
  //         message: 'Restaurant profile updated successfully',
  //         statusFlag: result.statusFlag,
  //         data: result.data, // ✅ This is the full restaurant/vendor object
  //       };
  //     }

  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       message: 'Restaurant profile updated successfully',
  //       data: result,
  //     };
  //   } catch (error) {
  //     console.error(error);
  //     return {
  //       statusCode: 500,
  //       status: 'error',
  //       message: 'Something went wrong',
  //       error: error.message || error,
  //     };
  //   }
  // }

  @Post('update')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'files', maxCount: 10 },
        { name: 'banner', maxCount: 1 },
        { name: 'add', maxCount: 1 },
      ],
      {
        storage: memoryStorage(), // ✅ Keep files in memory for S3 upload
        fileFilter: (req, file, callback) => {
          if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
            return callback(
              new BadRequestException('Only image files are allowed!'),
              false,
            );
          }
          callback(null, true);
        },
        limits: { fileSize: 5 * 1024 * 1024 },
      },
    ),
  )
  async update(
    @UploadedFiles()
    files: {
      files?: Express.Multer.File[];
      banner?: Express.Multer.File[];
      add?: Express.Multer.File[];
    },
    @Body() updateRestaurantDto: UpdateRestaurantDto,
    @Req() req: Request & { user?: { id: string; user_type: string } },
  ) {
    try {
      const restaurantId = updateRestaurantDto.restaurant_id;
      let user_id: string;
      let teamId: string;
      let getTeamVendorData = null;

      if (req.user?.user_type === 'vendor') {
        user_id = req.user.id;
        // console.log(`👤 Vendor user: using own id => ${user_id}`);
      } else if (req.user?.user_type === 'admin') {
        user_id = req.user.id;
        //  console.log(`👑 Admin user: using payload id => ${user_id}`);
      } else {
        teamId = req.user?.id;
        getTeamVendorData =
          await this.restaurantService.getTeamMemberById(teamId);
        user_id = getTeamVendorData.vendor_id;
        //  console.log(`👥 Team member: vendor_id => ${user_id}`);
      }

      // Get current restaurant
      const existing = await this.restaurantService.getById(restaurantId);
      let currentAssets = Array.isArray(existing?.assets)
        ? existing.assets
        : [];

      // ✅ Upload multiple files
      if (files?.files?.length) {
        for (const file of files.files) {
          const uploaded = await this.s3Service.uploadFile(file);
          currentAssets.push(uploaded.url); // store S3 URL
        }
      }

      // ✅ Upload additional single file
      if (files?.add?.length) {
        const uploaded = await this.s3Service.uploadFile(files.add[0]);
        currentAssets.push(uploaded.url);
      }

      updateRestaurantDto.assets = currentAssets;

      // ✅ Upload banner
      if (files?.banner?.length) {
        const uploaded = await this.s3Service.uploadFile(files.banner[0]);
        updateRestaurantDto.banner = uploaded.url;
      }

      // Update restaurant in DB
      const result = await this.restaurantService.update(
        updateRestaurantDto,
        user_id,
        req.user?.user_type,
      );

      if (result === 'ALREADY_EXIST') {
        return {
          statusCode: 400,
          status: 'fail',
          message: 'Name, phone, or email already exists',
        };
      }

      if (result?.statusFlag === 'REQUEST_CREATED_FOR_APPROVAL') {
        return {
          statusCode: 200,
          status: 'success',
          message: 'Restaurant profile updated successfully',
          statusFlag: result.statusFlag,
          data: result.data,
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        message: 'Restaurant profile updated successfully',
        data: result,
      };
    } catch (error) {
      console.error(error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Something went wrong',
        error: error.message || error,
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
      let vendorId = null;
      let teamId = null;
      let getTeamVendorData = null;

      if (req.user.user_type === 'vendor') {
        vendorId = req.user.id;
        // console.log(`👤 Vendor user: using own id => ${vendorId}`);
      } else {
        teamId = req.user.id;
        getTeamVendorData =
          await this.restaurantService.getTeamMemberById(teamId);
        vendorId = getTeamVendorData.vendor_id;
        //  console.log(`👥 Team member: vendor_id => ${vendorId}`);
      }
      //  const vendorId = req.user.id;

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
      // Assume vendorId from req.user.id (or pass it in body if needed)
      let user_id = null;
      let teamId = null;
      let getTeamVendorData = null;

      if (req.user.user_type === 'vendor') {
        user_id = req.user.id;
        console.log(`👤 Vendor user: using own id => ${user_id}`);
      } else {
        teamId = req.user.id;
        getTeamVendorData =
          await this.restaurantService.getTeamMemberById(teamId);
        user_id = getTeamVendorData.vendor_id;
        console.log(`👥 Team member: vendor_id => ${user_id}`);
      }
      let data = await this.restaurantService.updateOnlineStatusOfSpecifiedDay(
        body,
        user_id,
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
      // Assume vendorId from req.user.id (or pass it in body if needed)
      let user_id = null;
      let teamId = null;
      let getTeamVendorData = null;

      if (req.user.user_type === 'vendor') {
        user_id = req.user.id;
        console.log(`👤 Vendor user: using own id => ${user_id}`);
      } else {
        teamId = req.user.id;
        getTeamVendorData =
          await this.restaurantService.getTeamMemberById(teamId);
        user_id = getTeamVendorData.vendor_id;
        console.log(`👥 Team member: vendor_id => ${user_id}`);
      }
      const data = await this.restaurantService.deleteRestaurantTimings(
        body,
        user_id,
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

  // @UseInterceptors(
  //   FileFieldsInterceptor([{ name: 'files', maxCount: 10 }], {
  //     storage: diskStorage({
  //       destination: (req: any, file, callback) => {
  //         const uploadPath =
  //           './public/uploads/restaurants/' + req.user.id + '/extras';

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
  // @Post('extra-assets')
  // async addExtraAssets(
  //   @UploadedFiles() files,
  //   @Body() updateRestaurantDto: UpdateRestaurantDto,
  //   @Req() req: any,
  // ) {
  //   try {
  //     if (!Array.isArray(updateRestaurantDto.extras)) {
  //       updateRestaurantDto.extras = [];
  //     }
  //     if (files && files.files) {
  //       files.files.forEach((file) => {
  //         updateRestaurantDto.extras.push(file.path);
  //       });
  //     }

  //     let data = await this.restaurantService.addExtraAssets(
  //       updateRestaurantDto,
  //       req.user.id,
  //     );
  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       data: data,
  //       messasge: 'Assets uploaded successfully',
  //     };
  //   } catch (err) {
  //     if (files && files.files) {
  //       files.files.forEach((file) => {
  //         fs.unlink(file.path, (err) => {});
  //       });
  //     }
  //     return _500_error;
  //   }
  // }
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'files', maxCount: 10 }], {
      fileFilter: (req, file, callback) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
          return callback(
            new BadRequestException('Only image files are allowed!'),
            false,
          );
        }
        callback(null, true);
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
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
        for (const file of files.files) {
          // 👇 Upload each file to S3
          const uploaded = await this.s3Service.uploadFile(file);

          updateRestaurantDto.extras.push(uploaded.url); // S3 URL
        }
      }

      const data = await this.restaurantService.addExtraAssets(
        updateRestaurantDto,
        req.user.id,
      );

      return {
        statusCode: 200,
        status: 'success',
        data,
        message: 'Assets uploaded successfully',
      };
    } catch (err) {
      console.error(err);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Failed to upload assets',
      };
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

  @Get('get-banners')
  async getBanners() {
    try {
      const banners = await this.restaurantService.getBanners();

      return {
        statusCode: 200,
        status: 'success',
        data: banners,
        message: 'Banners fetched successfully',
      };
    } catch (err) {
      console.error('Error in controller:', err);
      throw new InternalServerErrorException({
        statusCode: err.statusCode || 500,
        status: 'error',
        message: err.message || 'Failed to fetch banners',
      });
    }
  }

  @Post('dashboard')
  async getDashboardData(@Body() body: { restaurant_id?: string }) {
    return this.restaurantService.getDashboardStats(body.restaurant_id);
  }
}
