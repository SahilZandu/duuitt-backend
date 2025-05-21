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
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Rider } from 'src/riders/entities/rider.schema';
import { Order } from './schema/order.schema';

@Controller('orders')
export class OrderController {
  constructor(
    private readonly parcelService: ParcelService,
    private readonly ridersService: RidersService,
    private readonly appReviewService: AppReviewService,
    private readonly rideService: RideService,
    private readonly commonService: CommonService,
    @InjectModel('Order') private readonly Order: Model<Order>,
    @InjectModel('Rider') private readonly riderModel: Model<Rider>,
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
  @Post('ofuser')
  async Parcels(@Req() request: any, @Body() body: any) {
    console.log(request, ' this is the request');
    try {
      if (!body.type) {
        return {
          statusCode: 400,
          data: null,
          message: 'Type should be customer or rider',
          status: 'success',
        };
      } else {
        if (body.type != 'customer' && body.type != 'rider') {
          return {
            statusCode: 400,
            data: null,
            message: 'Type should be customer or rider',
            status: 'success',
          };
        }
        if (
          body.order_type != 'food' &&
          body.order_type != 'ride' &&
          body.order_type != 'parcel' &&
          body.order_type != 'all'
        ) {
          return {
            statusCode: 400,
            data: null,
            status: 'success',
            message: 'order type can be parcel , food , ride , all',
          };
        }
      }
      let userID = request.user.id;
      if (request.user.user_type === 'admin') {
        if (body.type === 'customer') {
          userID = body.customer_id;
        } else {
          userID = body.rider_id;
        }
      }
      console.log(body, 'hi this is the body');
      console.log(userID, 'this is the user id');
      let data = await this.parcelService.ParcelsOfUser(
        userID,
        body.type,
        body.order_type,
        body.limit,
      );
      console.log('Data:', data); // Debugging line

      return {
        statusCode: HttpStatus.OK,
        data: data,
        status: 'success',
        code: 200,
        message: 'Order listing fetched successfully',
      };
    } catch (error) {
      return error;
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
      return _500_error;
    }
  }

  @Post('/rider-accept-order')
  @Roles(Role.RIDER)
  @UseGuards(RolesGuard)
  // async riderAcceptOrder(
  //   @Body() riderAcceptOrderDto: RiderAcceptOrderDto,
  //   @Req() request: any,
  // ) {
  //   console.log('here')
  //   try {
  //     let data = await this.parcelService.riderAcceptOrder(
  //       riderAcceptOrderDto,
  //       request.user,
  //     );
  //     let obj = {
  //       statusCode: 200,
  //       status: 'success',
  //       message: 'Rider accepted the order',
  //       data: null,
  //     };
  //     if (data == 'UNAVAILABLE') {
  //       obj.message = 'Rider is unavailable';
  //       obj.statusCode = 400;
  //       return obj;
  //     }
  //     if (data == 'ALREADY_ACCEPTED') {
  //       obj.message = 'Order already accepted by another rider';
  //       obj.statusCode = 400;
  //       return obj;
  //     }
  //     obj.data = data;
  //     return obj;
  //   } catch (error) {
  //     if (error instanceof BadRequestException) {
  //       return error.getResponse();
  //     }
  //     console.log(error);
  //     return {
  //       statusCode: 500,
  //       status: 'error',
  //       message: 'Internal server error',
  //     };
  //   }
  // }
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

      if (error instanceof BadRequestException || error instanceof InternalServerErrorException) {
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
        request.user.id,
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
        message: 'Order information fetched successfully',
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
  // @Post('match-order-otp')
  // async matchOtp(@Req() request: any, @Body() body: MatchOtpDto) {
  //   try {
  //     // console.log('🔐 Match OTP Request:', {
  //     //   userId: request.user?.id,
  //     //   requestBody: body,
  //     // });

  //     let out = await this.parcelService.matchOtp(request.user.id, body);
  //     if (out == 'NOT_MATCHED') {
  //       return {
  //         statusCode: 400,
  //         status: 'fail',
  //         data: null,
  //         message: 'The OTP you entered is incorrect.',
  //       };
  //     }

  //     if (out == 'WRONG') {
  //       return {
  //         statusCode: 400,
  //         status: 'error',
  //         data: null,
  //         message: 'An unexpected error occurred. Please try again.',
  //       };
  //     }

  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       message: 'success',
  //       data: out,
  //     };
  //   } catch (err) {
  //     return _500_error;
  //   }
  // }
  @Post('match-order-otp')
  async matchOtp(@Req() request: any, @Body() body: MatchOtpDto) {
    try {
      const out = await this.parcelService.matchOtp(request.user.id, body);

      if (out === 'NOT_MATCHED') {
        return {
          statusCode: 400,
          status: 'fail',
          data: null,
          message: 'The OTP you entered is incorrect.',
        };
      }

      if (out === 'WRONG') {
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
      console.error('❌ Error in matchOtp:', err);
      return {
        statusCode: 500,
        status: 'error',
        data: null,
        message: 'Something went wrong on the server.',
      };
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
      if (data == 'ALREADY_EXIST') {
        return {
          statusCode: 400,
          data: null,
          status: 'success',
          message: 'You have already given review to this app',
        };
      }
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

  @Get('eta-to-customer')
  async etaToCustomerLocation(@Query('order_id') order_id: string) {
    try {
      console.log('[HTTP] etaToCustomerLocation received', { order_id });

      if (!Types.ObjectId.isValid(order_id)) {
        throw new Error('Invalid order ID');
      }

      const order = await this.Order.findOne({
        _id: new Types.ObjectId(order_id),
      });

      if (
        !order ||
        !order.sender_address?.geo_location?.lat ||
        !order.sender_address?.geo_location?.lng
      ) {
        throw new Error('Order or sender geo location not found');
      }

      if (!order.rider_id) {
        throw new Error('No rider assigned to this order');
      }

      const rider = await this.riderModel.findOne({
        _id: order.rider_id,
      });

      if (
        !rider ||
        !rider.current_location?.lat ||
        !rider.current_location?.lng
      ) {
        throw new Error('Rider or rider location not found');
      }

      const originLat = parseFloat(rider.current_location.lat);
      const originLng = parseFloat(rider.current_location.lng);
      const destLat = parseFloat(order.sender_address.geo_location.lat);
      const destLng = parseFloat(order.sender_address.geo_location.lng);

      if (
        isNaN(originLat) ||
        isNaN(originLng) ||
        isNaN(destLat) ||
        isNaN(destLng)
      ) {
        throw new Error('Invalid coordinates');
      }

      const distance = this.calculateDistance(
        originLat,
        originLng,
        destLat,
        destLng,
      );
      const averageSpeed = 8.33; // meters per second
      const estimatedSeconds = Math.round(distance / averageSpeed);
      const formattedEta = this.formatEta(estimatedSeconds);

      return {
        success: true,
        data: {
          distance_km: +(distance / 1000).toFixed(2),
          eta: formattedEta,
          order_id,
          sender_address: order.sender_address,
          customer_location: { lat: destLat, lng: destLng },
        },
      };
    } catch (error) {
      console.error('[ETA Error]', error.message || error);
      return {
        success: false,
        message: error.message || 'Internal server error',
      };
    }
  }

  calculateDistance(
    originLat: number,
    originLng: number,
    destLat: number,
    destLng: number,
  ): number {
    const toRadians = (degree: number) => degree * (Math.PI / 180);

    const R = 6371000; // Earth radius in meters
    const φ1 = toRadians(originLat);
    const φ2 = toRadians(destLat);
    const Δφ = toRadians(destLat - originLat);
    const Δλ = toRadians(destLng - originLng);

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  formatEta(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}m ${secs}s`;
  }
}
