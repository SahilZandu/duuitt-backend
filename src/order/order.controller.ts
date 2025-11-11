import {
  Controller,
  Get,
  Post,
  Req,
  Body,
  Patch,
  Param,
  Delete,
  HttpStatus,
  Query,
  UseGuards,
  BadRequestException,
  InternalServerErrorException,
  Res,
  UseInterceptors,
} from '@nestjs/common';
import { Request } from 'express';
import { ParcelService } from './parcel.service';
import { CreateParcelDto } from './dto/create-parcel.dto';
import { UpdateParcelDto } from './dto/update-parcel.dto';
import { CancelOrderByRidersDto } from './dto/cancel-order-by-rider/cancel.dto';
import { _500_error } from '../common/utilities/500';
import { Roles } from '../common/decorators/roles/roles.decorator';
import { Role } from '../common/Enums/role.enum';
import { RolesGuard } from '../common/guards/roles/roles.guard';
import { RiderAcceptOrderDto } from './dto/rider-accept-order.dto';
import { CancelOrderDto } from './dto/cancel-parcel-order.dto';
import { RatingToRiderDto } from './dto/rating-to-rider.dto';
import { FindRiderDto } from './dto/find-rider.dto';
import { RidersService } from 'src/riders/riders.service';
import { MatchOtpDto } from './dto/match-otp.dto';
import { AppReviewDto } from './dto/app-review/app.dto';
import { AppReviewService } from './app.service';
import { RideService } from './ride.service';
import { CommonService } from './common.service';
import { AuthGuard } from '@nestjs/passport';
import { Response } from 'express';
import { Public } from 'src/common/decorators/public.decorator';

@Controller('orders')
export class OrderController {
  constructor(
    private readonly parcelService: ParcelService,
    private readonly ridersService: RidersService,
    private readonly appReviewService: AppReviewService,
    private readonly rideService: RideService,
    private readonly commonService: CommonService,
  ) {}

  // Create a new  order
  @Post()
  @Roles(Role.CUSTOMER)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  async create(
    @Body() createParcelDto: CreateParcelDto,
    @Req() request: Request,
  ) {
    try {
      console.log('Request User:', request.body); // Debugging line
      if (!request.body) {
        return {
          statusCode: 401,
          data: null,
          message: 'Unauthorized - User not found',
          status: 'failure',
        };
      }

      const data = await this.parcelService.create(createParcelDto, request);

      // Ensure correct response is returned
      return {
        statusCode: data.statusCode,
        data: data.data,
        message: data.message,
        status: data.status,
      };
    } catch (error) {
      console.error('Error:', error);
      return {
        statusCode: 500,
        data: null,
        message: 'Internal Server Error',
        status: 'failure',
      };
    }
  }

  // Update an order by ID   created by Shivendra
  @Post('/update-order-details/:id')
  @Roles(Role.CUSTOMER)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  async updateOrderById(
    @Param('id') id: string,
    @Body() createParcelDto: CreateParcelDto,
    @Req() request: Request,
  ) {
    try {
      const user = (request as any).user; // 👈 avoid typing error without modifying global Request type
      //  console.log('Request User:', user);

      if (!user) {
        return {
          statusCode: 401,
          data: null,
          message: 'Unauthorized - User not found',
          status: 'failure',
        };
      }

      const data = await this.parcelService.updateOrderById(
        id,
        createParcelDto,
        user,
      );
      //  console.log('Order Data:', data);

      return {
        statusCode: data.statusCode,
        data: data.data,
        message: data.message,
        status: data.status,
      };
    } catch (error) {
      console.error('Error:', error);
      return {
        statusCode: 500,
        data: null,
        message: 'Internal Server Error',
        status: 'failure',
      };
    }
  }

  // end of update order by id
  @Get()
  findAll() {
    return this.parcelService.findAll();
  }
  // @Post('ofuser')
  // async Parcels(@Req() request: any, @Body() body: any) {
  //   // console.log(request, ' this is the request');
  //   try {
  //     if (!body.type) {
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message: 'Type should be customer or rider',
  //         status: 'success',
  //       };
  //     } else {
  //       if (body.type != 'customer' && body.type != 'rider') {
  //         return {
  //           statusCode: 400,
  //           data: null,
  //           message: 'Type should be customer or rider',
  //           status: 'success',
  //         };
  //       }
  //       if (
  //         body.order_type != 'food' &&
  //         body.order_type != 'ride' &&
  //         body.order_type != 'parcel' &&
  //         body.order_type != 'all'
  //       ) {
  //         return {
  //           statusCode: 400,
  //           data: null,
  //           status: 'success',
  //           message: 'order type can be parcel , food , ride , all',
  //         };
  //       }
  //     }
  //     let userID = request.user.id;
  //     if (request.user.user_type === 'admin') {
  //       if (body.type === 'customer') {
  //         userID = body.customer_id;
  //       } else {
  //         userID = body.rider_id;
  //       }
  //     }
  //     // console.log(body, 'hi this is the body');
  //     // console.log(userID, 'this is the user id');
  //     let data = await this.parcelService.ParcelsOfUser(
  //       userID,
  //       body.type,
  //       body.order_type,
  //       body.limit,
  //     );
  //     //  console.log('Data:', data); // Debugging line

  //     return {
  //       statusCode: HttpStatus.OK,
  //       data: data,
  //       status: 'success',
  //       code: 200,
  //       message: 'Order listing fetched successfully',
  //     };
  //   } catch (error) {
  //     return error;
  //   }
  // }
  @Post('ofuser')
  async Parcels(@Req() request: any, @Body() body: any) {
    try {
      // --- Step 1: Validate request ---
      const validTypes = ['customer', 'rider'];
      const validOrderTypes = ['food', 'ride', 'parcel', 'all'];

      if (!body.type || !validTypes.includes(body.type)) {
        return {
          statusCode: 400,
          data: null,
          status: 'error',
          message: 'Type should be customer or rider',
        };
      }
      if (!body.order_type || !validOrderTypes.includes(body.order_type)) {
        return {
          statusCode: 400,
          data: null,
          status: 'error',
          message: 'Order type can be parcel, food, ride, all',
        };
      }

      const limit = parseInt(body.limit) || 10;
      const page = parseInt(body.page) || 1;
      const skip = (page - 1) * limit;

      // --- Step 2: Determine user ID ---
      let userID = request.user.id;
      if (request.user.user_type === 'admin') {
        userID = body.type === 'customer' ? body.customer_id : body.rider_id;
      }

      // --- Step 3: Fetch orders ---
      const orders = await this.parcelService.getOrdersOfUser(
        userID,
        body.type,
        body.order_type,
        skip,
        limit,
      );

      return {
        statusCode: 200,
        status: 'success',
        message: 'Order listing fetched successfully',
        data: {
          totalRecords: orders.totalRecords,
          totalPages: Math.ceil(orders.totalRecords / limit),
          currentPage: page,
          nextPage:
            page < Math.ceil(orders.totalRecords / limit) ? page + 1 : null,
          prevPage: page > 1 ? page - 1 : null,
          limit,
          orders: orders.data,
        },
      };
    } catch (error) {
      console.error(error);
      return {
        statusCode: 500,
        data: null,
        status: 'error',
        message: 'Internal server error',
      };
    }
  }

  @Get('/info/:id')
  async findOne(@Param('id') id: string, @Req() request: any) {
    try {
      return {
        statusCode: 200,
        status: 'success',
        message: 'Parcel information fetched successfully',
        data: await this.parcelService.findOne(id, request.user.id),
      };
    } catch (error) {
      return _500_error;
    }
  }

  @Patch(':id')
  @Roles(Role.CUSTOMER)
  @UseGuards(RolesGuard)
  update(
    @Param('id') id: string,
    @Body() updateParcelDto: UpdateParcelDto,
    @Req() request: any,
  ) {
    return this.parcelService.update(+id, updateParcelDto, request.user.id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.parcelService.remove(+id);
  }
  @Get('detail/:id')
  async detail(@Param('id') id: string, @Req() request: Request) {
    let data = await this.parcelService.detail(id, request);
    return {
      statusCode: HttpStatus.OK,
      data: data,
    };
  }
  @Post('/update-order-status/')
  // @Roles(Role.RIDER)
  // @Roles(Role.CUSTOMER)
  // @UseGuards(RolesGuard)
  async UpdateOrderStatus(
    @Body() updateParcelOrderDto: RiderAcceptOrderDto,
    @Req() request: any,
  ) {
    try {
      let data = await this.parcelService.UpdateOrderStatus(
        updateParcelOrderDto,
        request.user,
      );

      if (!data) {
        return {
          statusCode: 400,
          status: 'error',
          message: 'Order status not updated',
          data: null,
        };
      }

      // ✅ Get status from request, and order_type from returned data
      const { status } = updateParcelOrderDto;
      const { order_type } = data;

      let message = 'Order status updated';

      // Handle messages for 'ride' order type
      if (order_type === 'ride') {
        if (status === 'completed') {
          message = 'Your ride has been completed successfully.';
        } else if (status === 'rejected') {
          message = 'The rider has rejected your ride request.';
        } else if (status === 'deleted') {
          message = 'The ride request has been deleted.';
        } else if (status === 'pending') {
          message = 'Your ride request is pending.';
        } else if (status === 'accepted') {
          message = 'Your ride request has been accepted.';
        } else if (status === 'arrive_to_pick') {
          message = 'Rider has arrived to pick you up.';
        } else if (status === 'picked') {
          message = 'You have been picked up. Enjoy your ride!';
        } else {
          message = 'Your ride status has been updated.';
        }
      }

      // Handle messages for 'parcel' order type
      else if (order_type === 'parcel') {
        if (status === 'pending') {
          message = 'Parcel order is pending. We will update you soon.';
        } else if (status === 'deleted') {
          message = 'The parcel order has been deleted.';
        } else if (status === 'completed') {
          message = 'Your parcel has been delivered successfully.';
        } else if (status === 'rejected') {
          message = 'Your parcel order was rejected.';
        } else if (status === 'arrived_to_destination') {
          message = 'Your parcel has arrived at the destination.';
        } else {
          message = "Parcel order's status has been updated.";
        }
      }
      return {
        statusCode: 200,
        status: 'success',
        message,
        data,
      };
    } catch (error) {
      console.log('Error in UpdateOrderStatus:', error);
      return _500_error;
    }
  }

  @Post('/rider-accept-order')
  @Roles(Role.RIDER)
  @UseGuards(RolesGuard)
  async riderAcceptOrder(
    @Body() riderAcceptOrderDto: RiderAcceptOrderDto,
    @Req() request: any,
  ) {
    try {
      const data = await this.parcelService.riderAcceptOrder(
        riderAcceptOrderDto,
        request.user,
      );
      console.log(data, ' it is the output');

      if (data === 'UNAVAILABLE') {
        return {
          statusCode: 400,
          status: 'error',
          message: 'Rider is unavailable',
          data: null,
        };
      }

      if (data === 'ALREADY_ACCEPTED') {
        return {
          statusCode: 400,
          status: 'error',
          message: 'Order already accepted by another rider',
          data: null,
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        message: 'Rider accepted the order',
        data,
      };
    } catch (error) {
      console.error('❌ riderAcceptOrder Error:', error);

      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        return error.getResponse();
      }

      return {
        statusCode: 500,
        status: 'error',
        message: 'Internal server error',
        data: null,
      };
    }
  }
  @Roles(Role.CUSTOMER, Role.RIDER)
  @UseGuards(RolesGuard)
  @Post('cancel')
  async cancel(@Body() cancelOrderDto: CancelOrderDto, @Req() request: any) {
    try {
      cancelOrderDto.user_type = request.user.user_type;
      cancelOrderDto.user_id = request.user.id;

      let data = await this.commonService.cancelOrder(cancelOrderDto);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        code: 200,
        message: 'Order cancelled successfully',
      };
    } catch (error) {
      return _500_error;
    }
  }

  @Roles(Role.CUSTOMER)
  @UseGuards(RolesGuard)
  @Post('rate-to-rider')
  async RateToRider(
    @Body() ratingToRiderDto: RatingToRiderDto,
    @Req() request: any,
  ) {
    try {
      let data = await this.parcelService.RateToRider(
        ratingToRiderDto,
        request.user.id,
      );
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        code: 200,
        message: 'Rating and review given successfully',
      };
    } catch (error) {
      return _500_error;
    }
  }
  @Post('get-remaining-distance')
  async getRemainingDistence(
    @Body() body: { lat1: string; lng1: string; lat2: string; lng2: string },
  ) {
    try {
      let data = await this.parcelService.getRemainingDistence(
        body.lat1,
        body.lng1,
        body.lat2,
        body.lng2,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        messsage: 'Distence difference',
      };
    } catch (error) {
      return _500_error;
    }
  }

  @Post('find-rider')
  async FindRider(@Body() findRiderDto: FindRiderDto, @Req() request: any) {
    try {
      let data = await this.parcelService.findRiderInRange(findRiderDto);
      if (!data) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'No rider avialable within range',
        };
      }
      let data2 = await this.parcelService.update(
        findRiderDto.parcel_id,
        findRiderDto,
        request.user,
      );
      return {
        statusCode: 200,
        data: { riders: data, order: data2 },
        status: 'success',
        message: 'success',
      };
    } catch (error) {
      console.log(error);
      return _500_error;
    }
  }
  @Get('/pending-list')
  async PendingOrderOfRiderList(@Req() request: any) {
    try {
      let data = await this.commonService.pendingOrderOfRiderList(
        request.user.id,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Parcel information fetched successfully',
      };
    } catch (error) {
      return _500_error;
    }
  }
  @Post('pending-for-customer')
  async PendingOrderOfCustomers(@Req() request: any, @Body() body: any) {
    try {
      let data = await this.commonService.pendingOrderOfCustomrList(
        request.user.id,
        body,
      );
      return {
        statusCode: 200,
        data: data,
        message: 'Pending orders of customers fetched successfully',
        status: 'success',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }
  @Get('/in-process')
  async OrderInProcess(@Req() request: any) {
    try {
      let data = await this.parcelService.OrderInProcess(request.user);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Order in processing',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('accepted-parcel-info')
  async AcceptedParcelInfo(@Body() body: any, @Req() request: any) {
    try {
      if (!body.parcel_id) {
        return {
          statusCode: 400,
          status: 'success',
          message: 'parcel id is required',
          data: null,
        };
      }

      let data = await this.parcelService.acceptedParcelInfo(
        body.parcel_id,
        request.user.id,
      );
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Accepted parcel information',
      };
    } catch (error) {
      return _500_error;
    }
  }
  @Post('match-order-otp')
  async matchOtp(@Req() request: any, @Body() body: MatchOtpDto) {
    try {
      // console.log('🔐 Match OTP Request:', {
      //   userId: request.user?.id,
      //   requestBody: body,
      // });

      let out = await this.parcelService.matchOtp(request.user.id, body);
      if (out == 'NOT_MATCHED') {
        return {
          statusCode: 400,
          status: 'fail',
          data: null,
          message: 'The OTP you entered is incorrect.',
        };
      }

      if (out == 'WRONG') {
        return {
          statusCode: 400,
          status: 'error',
          data: null,
          message: 'An unexpected error occurred. Please try again.',
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        message: 'success',
        data: out,
      };
    } catch (err) {
      console.error('❌ matchOtp Error:', err);
      return _500_error;
    }
  }
  @Post('/app-feedback')
  async feedback(@Req() request: any, @Body() body: AppReviewDto) {
    try {
      body.user_id = request.user.id;

      let data = await this.appReviewService.feedback(
        body,
        request.user.id,
        request.user.user_type,
      );
      // if (data == 'ALREADY_EXIST') {
      //   return {
      //     statusCode: 400,
      //     data: null,
      //     status: 'success',
      //     message: 'You have already given review to this app',
      //   };
      // }
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Feedback updated successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Get('/app-feedback-listing')
  async appFeedbackListing(
    @Query('type') type: string,
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Req() req: Request, // to get base URL
  ) {
    try {
      if (!type) {
        return {
          statusCode: 400,
          data: null,
          message: 'Type is required (vendor, rider, customer)',
          status: 'error',
        };
      }

      const pageNumber = parseInt(page) || 1;
      const limitNumber = parseInt(limit) || 10;

      const baseUrl = `${req.protocol}://${req.get('host')}${req.originalUrl.split('?')[0]}`;

      const data = await this.appReviewService.appFeedbackListing(
        type,
        pageNumber,
        limitNumber,
        baseUrl,
      );

      return {
        statusCode: 200,
        data,
        message: 'App feedback fetched successfully',
        status: 'success',
      };
    } catch (error) {
      console.error('appFeedbackListingError', error);
      return {
        statusCode: 500,
        data: null,
        message: 'Internal server error',
        status: 'error',
      };
    }
  }

  /**** recent order of customer NOT IN USE */
  @Post('/recent-order')
  async recentRide(@Req() request: any, @Body() body: any) {
    try {
      let data = await this.commonService.recentOrder(request.user.id, body);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Recent order information fetched successfuly',
      };
    } catch (err) {
      return _500_error;
    }
  }

  /****** pending order for rider********/
  @Post('/recent-pending-order')
  async recentPendingOrderOfRider(@Req() request: any) {
    try {
      let data = await this.commonService.recentPendingOrderOfRider(
        request.user.id,
      );
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Recent pending order fetched successfully',
      };
    } catch (error) {
      console.error('Error in recentPendingOrderOfRider:', error);
      return _500_error;
    }
  }
  /******Update Parcel price  by user *** */
  @Post('/update-parcel-price')
  async updateParcelPrice(@Body() body: any, @Req() req: any) {
    try {
      if (!body.order_id && !body.amount) {
        return {
          statusCode: 400,
          data: null,
          status: 'success',
          message: 'Order id/Amount is required',
        };
      }
      return {
        statusCode: 200,
        data: await this.parcelService.updateParcelPrice(
          body.order_id,
          req.user.id,
          body.amount,
        ),
        status: 'success',
        message: 'Order amount updated',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }
  @Get('track-order')
  async trackOrder(@Req() request: any, @Body() body: any) {
    try {
      let data = await this.commonService.TrackOrders(request.user.id);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Tracking orders list fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  /****Order cancelled by riders**** */
  @Post('cancelled-by-riders')
  async OrderCancelledByRiders(
    @Req() request: any,
    @Body() cancelOrderDto: CancelOrderDto,
  ) {
    try {
      cancelOrderDto.user_type = request.user.user_type;
      cancelOrderDto.user_id = request.user.id;
      let data = await this.commonService.cancelOrder(cancelOrderDto);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Order cancelled successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Post('order-reached-at-receiver')
  async orderReachedAtReceiver(@Req() request: any, @Body() body: any) {
    try {
      return {
        statusCode: 200,
        data: '',
        message: 'success',
        status: 'success',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Get('delete-old-orders')
  async deleteOldOrders() {
    const result = await this.parcelService.deleteOldOrders();
    return {
      statusCode: 200,
      data: result,
      message: 'Old orders deleted successfully',
      status: 'success',
    };
  }

  @Post('get-no-completed-order-details')
  async getNoCompletedOrderDetails(
    @Req() request: any,
    @Body('order_id') order_id: string,
    @Body() body: any,
  ) {
    try {
      const data =
        await this.parcelService.getNoCompletedOrderDetails(order_id);

      if (!data) {
        return {
          success: false,
          message: 'Order is already completed. No data available.',
        };
      }

      return {
        success: true,
        message: `Details fetched for order ${order_id}`,
        data: data,
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Something went wrong',
      };
    }
  }

  @Post('remaining-distance')
  async getRemainingDistance(
    @Body()
    body: {
      sender_lat: string;
      sender_lng: string;
      receiver_lat: string;
      receiver_lng: string;
    },
  ) {
    const { sender_lat, sender_lng, receiver_lat, receiver_lng } = body;

    if (!sender_lat || !sender_lng || !receiver_lat || !receiver_lng) {
      throw new BadRequestException('All coordinates must be provided');
    }

    const result = await this.parcelService.calculateDistanceAndETA(
      sender_lat,
      sender_lng,
      receiver_lat,
      receiver_lng,
    );

    return {
      statusCode: 200,
      data: {
        distance: `${result.distanceKm} km`,
        duration: result.duration,
      },
      message: 'success',
      status: true,
    };
  }
  @Post('update-order-arrived-time')
  async getOrderArrivedUpdated(
    @Body() body: { order_id: string; lat: number; lng: number },
  ) {
    const { order_id, lat, lng } = body;

    if (!order_id || lat === undefined || lng === undefined) {
      return {
        success: false,
        message: 'Order ID, latitude, and longitude are required',
        statusCode: 400,
      };
    }

    try {
      const result = await this.parcelService.getOrderArrivedUpdated(
        order_id,
        Number(lat),
        Number(lng),
      );

      if (!result) {
        return {
          statusCode: 404,
          message: 'Unable to update arrival time',
          status: 'error',
        };
      }

      return {
        statusCode: 200,
        data: {
          arrival_time: result.arrival_time,
          eta_minutes: result.eta_minutes,
          source: result.source, // either 'google' or 'fallback'
        },
        message: 'Order arrival time updated successfully',
        status: 'success',
      };
    } catch (error) {
      console.error('Controller error:', error.message);
      return {
        statusCode: 500,
        message: 'Something went wrong while updating arrival time',
        status: 'error',
      };
    }
  }
  @Post('get-week-wise-earning-invoice')
  async getWeekWiseEarningInvoice(@Body() body: { week: string }) {
    const { week } = body;

    if (!week) {
      throw new BadRequestException('Week is required');
    }

    try {
      const result = await this.parcelService.getWeekWiseEarningInvoice(week);

      return {
        statusCode: 200,
        data: result,
        message: 'Week-wise earning invoice fetched successfully',
        status: 'success',
      };
    } catch (error) {
      console.error('Error fetching week-wise earning invoice:', error);
      return _500_error;
    }
  }

  @Post('send-mail-week-wise-rider-earning-pdf')
  async SendMailRiderWeekWiseEarningInvoice(
    @Body() body: { week: string; rider_ids?: string[] },
  ) {
    const { week, rider_ids } = body;

    if (!week) {
      throw new BadRequestException('Week is required');
    }

    try {
      // ✅ The service now handles PDF generation and sending emails
      const reports =
        await this.parcelService.SendMailRiderWeekWiseEarningInvoice(
          week,
          rider_ids,
        );

      return {
        statusCode: 200,
        data: reports,
        message: 'Week-wise earning invoices generated and sent successfully',
        status: 'success',
      };
    } catch (error) {
      console.error('Error sending week-wise earning invoices:', error);
      return {
        statusCode: 500,
        message: 'Something went wrong while sending invoices',
        status: 'error',
      };
    }
  }

  @Post('rider-daily-activity-report')
  async riderDailyActivityReport(
    @Body()
    body: {
      filterType: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';
      date?: string;
      startDate?: string;
      endDate?: string;
    },
  ) {
    if (!body.filterType) {
      return {
        statusCode: 400,
        message: 'Filter type is required',
        status: 'error',
      };
    }

    const report = await this.parcelService.riderActivityReport(body);

    return report; // service will handle all responses
  }
  @Public()
  @Get('food-order-invoice/:id')
  async getInvoice(@Param('id') id: string, @Res() res: Response) {
    // Important: do not `return` here
    await this.parcelService.generateInvoice(id, res);
  }

  @Public()
  @Get('rider-parcel-order-invoice/:id')
  async getParcelInvoice(@Param('id') id: string, @Res() res: Response) {
    await this.parcelService.generateParcelInvoice(id, res);
  }
  @Public()
  @Get('food-order-summary/:id')
  async getOrderSummary(@Param('id') id: string, @Res() res: Response) {
    await this.parcelService.generateOrderSummary(id, res);
  }

  @Public()
  @Get('rider-parcel-order-summary/:id')
  async getParcelOrderSummary(@Param('id') id: string, @Res() res: Response) {
    await this.parcelService.generateParcelOrderSummary(id, res);
  }

  @Get('get-order-cancel-24hrs-automatically')
  async getOrderCancel24hrsAutomatically() {
    const result = await this.parcelService.getOrderCancel24hrsAutomatically();
    return {
      statusCode: 200,
      data: result,
      message: 'Orders cancelled successfully',
      status: 'success',
    };
  }

  @Post('get-customer-wise-order-rider-detail')
  async getCustomerWiseOrderRiderDetails(@Body() body: { order_id: string }) {
    try {
      if (!body.order_id) {
        return {
          statusCode: 400,
          status: 'failure',
          message: 'order_id is required',
        };
      }

      const data = await this.parcelService.getCustomerWiseOrderRiderDetails(
        body.order_id,
      );

      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Customer and rider details fetched successfully',
      };
    } catch (error) {
      console.error('error', error);
      return {
        statusCode: 500,
        status: 'failure',
        data: null,
        message: 'An error occurred while fetching order rider details',
      };
    }
  }

  @Get('get-not-completed-orders')
  async getNotCompletedOrders() {
    try {
      const data = await this.parcelService.getNotCompletedOrders();
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Not completed orders fetched successfully',
      };
    } catch (error) {
      console.error('error', error);
      return {
        statusCode: 500,
        status: 'failure',
        data: null,
        message: 'An error occurred while fetching not completed orders',
      };
    }
  }

  @Post('cancel-not-completed-order-admin')
  async cancelNotCompletedOrderByAdmin(
    @Body() body: { order_id: string; reason: string },
  ) {
    if (!body.order_id || !body.reason) {
      return {
        statusCode: 400,
        status: 'failure',
        message: 'order_id and reason are required',
      };
    }

    const result = await this.parcelService.cancelNotCompletedOrderByAdmin(
      body.order_id,
      body.reason,
    );
    // The service already handles response structure (statusCode, status, message)
    return result;
  }

  @Get('get-all-completed-cancelled-orders')
  async GetAllCompletedAndCancelledOrders() {
    try {
      const data = await this.parcelService.GetAllCompletedAndCancelledOrders();
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Completed and cancelled orders fetched successfully',
      };
    } catch (error) {
      console.error('error', error);
      return {
        statusCode: 500,
        status: 'failure',
        data: null,
        message: 'An error occurred while fetching orders',
      };
    }
  }
  @Get('view-completed-cancelled-order/:id')
  async ViewCompletedAndCancelledOrder(@Param('id') id: string) {
    try {
      const data = await this.parcelService.ViewCompletedAndCancelledOrder(id);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Order details fetched successfully',
      };
    } catch (error) {
      console.error('error', error);
      return {
        statusCode: 500,
        status: 'failure',
        data: null,
        message: 'An error occurred while fetching order details',
      };
    }
  }

  @Post('direction-googlemap-logs-hit')
  async directionGoogleMapLogsHit(@Body() body: any) {
    // Fast response - service handles async logging internally
    return await this.parcelService.directionGoogleMapLogsHit(body);
  }

  @Get('direction-googlemap-logs-fetch/:order_id')
  async directionGoogleMapLogsFetch(@Param('order_id') order_id: string) {
    return await this.parcelService.directionGoogleMapLogsFetch(order_id);
  }

  @Get('direction-googlemap-logs-without-order-id')
  async directionGoogleMapLogsWithoutOrderId() {
    return await this.parcelService.directionGoogleMapLogsWithoutOrderId();
  }
}
