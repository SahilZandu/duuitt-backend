import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Req,
  UseGuards,
  Query,
} from '@nestjs/common';
import { FoodOrderService } from './food-order.service';
import { CreateFoodOrderDto } from './dto/create-food-order.dto';
import { UpdateFoodOrderDto } from './dto/update-food-order.dto';
import { RiderAcceptOrderDto } from 'src/order/dto/rider-accept-order.dto';
import { _500_error } from 'src/common/utilities/500';
import { Roles } from 'src/common/decorators/roles/roles.decorator';
import { Role } from 'src/common/Enums/role.enum';
import { RolesGuard } from 'src/common/guards/roles/roles.guard';
import { Types } from 'mongoose';
import { AcceptFoodOrderDto } from './dto/accept-food-order.dto';
import { GetOrderHistoryDto } from './dto/GetOrderHistoryDto';
import { GetVendorOrderReportDto } from './dto/get-vendor-order-report.dto';

@Controller('food-order')
export class FoodOrderController {
  constructor(private readonly foodOrderService: FoodOrderService) {}

  @Post()
  async create(
    @Body() createFoodOrderDto: CreateFoodOrderDto,
    @Req() req: any,
  ) {
    try {
      const data = await this.foodOrderService.create(
        createFoodOrderDto,
        req.user.id,
      );
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Order created successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }
  @Post('/fetch_restaurant_orders')
  async findAll(@Body() body: any) {
    try {
      const data = await this.foodOrderService.findAll(
        body.restaurant_id,
        body.order_type,
      );
      return {
        statusCode: 200,
        data,
        status: 'success',
        message: 'Fetched restaurant orders successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Post('/orders-of-restaurant')
  async OrderOfRestaurant(@Body() body: any) {
    try {
      let data = await this.foodOrderService.OrderOfRestaurant(
        body.restaurant_id,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Order fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Post('/get')
  async findOne(@Body() updateFoodOrderDto: UpdateFoodOrderDto) {
    try {
      const data = await this.foodOrderService.findOne(
        updateFoodOrderDto.food_order_id,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Order fetched succefully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Get('/get-tracking-order')
  async trackingOrder(@Body() body: any, @Req() req: any) {
    try {
      const data = await this.foodOrderService.getTrackingOrder(req.user.id);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Order fetched succefully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/get-waiting-order')
  async getWaitingOrders(@Body() body: any, @Req() request: any) {
    try {
      const { restaurant_id } = body;

      if (!restaurant_id) {
        return {
          statusCode: 400,
          status: 'error',
          message: 'restaurant_id is required',
        };
      }
      let user_id = null;
      let teamId = null;
      let getTeamVendorData = null;

      if (request.user.user_type === 'vendor') {
        user_id = request.user.id;
        console.log(`👤 Vendor user: using own id => ${user_id}`);
      } else {
        teamId = request.user.id;
        getTeamVendorData =
          await this.foodOrderService.getTeamMemberById(teamId);
        user_id = getTeamVendorData.vendor_id;
        console.log(`👥 Team member: vendor_id => ${user_id}`);
      }

      const orders =
        await this.foodOrderService.getWaitingOrdersByRestaurant(restaurant_id);

      return {
        statusCode: 200,
        status: 'success',
        message: 'Waiting orders fetched successfully',
        data: orders,
      };
    } catch (err) {
      console.error('Error fetching waiting orders:', err);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Internal server error',
      };
    }
  }

  @Post('/update-order-status')
  // @Roles(Role.VENDOR)
  // @UseGuards(RolesGuard)
  async update(@Body() updateFoodOrderDto: UpdateFoodOrderDto) {
    try {
      const data: any = await this.foodOrderService.update(updateFoodOrderDto);

      // Handle known string error responses
      if (data === 'ORDER_ACCEPTANCE_TIMEOUT') {
        return {
          statusCode: 400,
          status: 'error',
          message: 'Order acceptance timeout',
        };
      }

      if (data === 'ORDER_NOT_FOUND') {
        return {
          statusCode: 404,
          status: 'error',
          message: 'Order not found',
        };
      }

      if (data === 'RIDER_NOT_ASSIGNED') {
        return {
          statusCode: 404,
          status: 'error',
          message:
            'This order cannot proceed because no rider is assigned. Please search for and assign a rider to continue.',
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Food order updated',
      };
    } catch (err) {
      console.error(err);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Internal server error',
      };
    }
  }

  @Post('find-rider-for-order')
  async findRider(@Body('orderId') orderId: string) {
    // Custom error if orderId is missing or invalid
    if (!orderId || !Types.ObjectId.isValid(orderId)) {
      return {
        success: false,
        message: 'Invalid or missing order ID',
        data: [],
      };
    }

    try {
      const foundRiders = await this.foodOrderService.findRiderForFoodOrder(
        new Types.ObjectId(orderId),
      );

      return {
        success: true,
        message: foundRiders.length
          ? `${foundRiders.length} rider(s) found`
          : 'No riders found in radius',
        data: foundRiders,
      };
    } catch (error) {
      console.error('Error finding rider:', error);
      return {
        success: false,
        message: error.message || 'Something went wrong',
        data: [],
      };
    }
  }
  @Post('rider/accept-food-order')
  async acceptOrderByRider(@Body() body: AcceptFoodOrderDto) {
    return this.foodOrderService.acceptOrderByRider(body);
  }

  @Post('rider/picked-food-order')
  async pickedOrderByRider(@Body() body: AcceptFoodOrderDto) {
    return this.foodOrderService.pickedOrderByRider(body);
  }

  @Post('rider/complete-food-order')
  async completeOrderByRider(@Body() body: AcceptFoodOrderDto) {
    return this.foodOrderService.completeOrderByRider(body);
  }

  @Post('rider/decline-food-order')
  async declineOrderByRider(@Body() body: AcceptFoodOrderDto) {
    return this.foodOrderService.cancelOrderByRider(body);
  }
  @Post('rider/cancel-food-order')
  async cancelFoodOrderByRider(@Body() body: AcceptFoodOrderDto) {
    return this.foodOrderService.cancelFoodOrderByRider(body);
  }

  @Post('/get-order-by-status')
  async getOrderByStatus(@Body() body: any): Promise<any> {
    try {
      const { restaurant_id, status } = body;

      // Basic validation
      if (!restaurant_id || !status) {
        return {
          statusCode: 400,
          status: 'error',
          message: 'restaurant_id and status are required',
        };
      }

      const orders = await this.foodOrderService.getOrdersByRestaurantStatus(
        restaurant_id,
        status,
      );

      return {
        statusCode: 200,
        status: 'success',
        message: `Orders with status '${status}' for restaurant fetched successfully`,
        data: orders,
      };
    } catch (error) {
      console.error('Error fetching orders by status:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Internal server error',
      };
    }
  }

  @Delete(':id')
  async deleteorder(@Param('id') id: string) {
    try {
      const result = await this.foodOrderService.deleteorder(id);
      return {
        statusCode: 200,
        status: 'success',
        message: 'Food order deleted successfully',
        data: result,
      };
    } catch (err) {
      console.error('Error in delete:', err);
      return _500_error;
    }
  }

  @Post('/repeated-order-list')
  async RepeatOrder(@Body() body: any, @Req() req: any) {
    try {
      const { lat, lng } = body.delivery_address.geo_location;
      const data = await this.foodOrderService.RepeatOrderList(
        req.user.id,
        lat,
        lng,
      );
      return {
        statusCode: 200,
        status: 'success',
        data,
        message: 'Nearby repeated orders within 10km',
      };
    } catch (err) {
      console.log('error', err);
      return _500_error;
    }
  }

  @Post('/recomended-items')
  async RecomendedOrder(
    @Body() body: { near_by: { lat: number; lng: number } },
  ) {
    try {
      const { lat, lng } = body.near_by;
      const data = await this.foodOrderService.RecomendedOrder(lat, lng);
      return {
        statusCode: 200,
        status: 'success',
        data,
        message: 'Restaurants fetched successfully',
      };
    } catch (err) {
      console.error('Controller Error:', err);
      return _500_error;
    }
  }

  @Post('/accept-order')
  async riderAcceptOrder(
    @Body() riderAcceptOrderDto: RiderAcceptOrderDto,
    @Req() request: any,
  ) {
    try {
      console.log('hittt ----/accept route');
      let data = await this.foodOrderService.riderAcceptOrder(
        riderAcceptOrderDto,
        request.user,
      );
      let obj = {
        statusCode: 200,
        status: 'success',
        message: 'Rider accepted the order',
        data: null,
      };
      if (data == 'UNAVAILABLE') {
        obj.message = 'Rider is unavailable';
        obj.statusCode = 400;
        return obj;
      }
      if (data == 'ALREADY_ACCEPTED') {
        obj.message = 'Order already accepted by another rider';
        obj.statusCode = 400;
        return obj;
      }
      obj.data = data;
      return obj;
    } catch (error) {
      console.log(error);
      return _500_error;
    }
  }

  @Post('decline-order')
  async declineOrder(@Body() body: any) {
    try {
      if (
        body.status != 'declined' ||
        !body.order_declined_by ||
        !body.food_order_id
      ) {
        return {
          statusCode: 400,
          data: null,
          status: 'success',
          message: 'Food order id and Status and Order declined by is required',
        };
      }
      let data = await this.foodOrderService.declineStatus(body);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Order declined successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/get-order-history')
  // @Roles(Role.VENDOR)
  // @UseGuards(RolesGuard)
  async getOrderHistory(@Body() body: GetOrderHistoryDto) {
    try {
      const { restaurant_id, status, search, limit = 20 } = body;

      const orders = await this.foodOrderService.getOrderHistory(
        restaurant_id,
        status,
        search,
        limit,
      );

      return {
        statusCode: 200,
        status: 'success',
        message: 'Order history fetched successfully',
        data: orders,
      };
    } catch (err) {
      console.error('Error fetching order history:', err);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Internal server error',
      };
    }
  }

  @Post('/get-vendor-order-report')
  // @Roles(Role.VENDOR)
  // @UseGuards(RolesGuard)
  async getVendorOrderReport(@Body() body: GetVendorOrderReportDto) {
    try {
      const report = await this.foodOrderService.generateVendorOrderReport(
        body.restaurant_id,
        body.range,
      );

      return {
        statusCode: 200,
        status: 'success',
        message: 'Vendor order report fetched successfully',
        data: report,
      };
    } catch (error) {
      console.error('Error fetching vendor order report:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Internal server error',
      };
    }
  }

  // Payment Logs Start
  @Post('/get-restaurant-payment-collection-logs')
  // @Roles(Role.VENDOR)
  // @UseGuards(RolesGuard)
  async getPaymentLogs(@Body() body: any) {
    const { restaurant_id, status = 'all', search = '' } = body;

    const data = await this.foodOrderService.getRestaurantPaymentLogs(
      restaurant_id,
      status,
      search,
    );

    return {
      statusCode: 200,
      data: data,
      message: 'success',
      status: 'success',
    };
  }
  // Payment Logs End

  @Post('/cancel-food-order-by-customer')
  async cancelFoodOrderByCustomer(@Body() body: any) {
    const { order_id } = body;

    if (!order_id) {
      return {
        statusCode: 400,
        status: 'error',
        message: 'Order ID is required',
      };
    }

    try {
      const result =
        await this.foodOrderService.cancelFoodOrderByCustomer(order_id);

      if (result) {
        return {
          statusCode: 200,
          status: 'success',
          message: 'Order cancelled successfully',
          data: result,
        };
      } else {
        return {
          statusCode: 404,
          status: 'error',
          message: 'Order not found or cannot be cancelled',
        };
      }
    } catch (err) {
      console.error('Error cancelling food order:', err);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Internal server error while cancelling order',
      };
    }
  }

  @Post('/get-order-id-wise-details')
  async getOrderIDWiseDetails(@Body() body: any) {
    const { order_id } = body;

    if (!order_id) {
      return {
        statusCode: 400,
        status: 'error',
        message: 'Order ID is required',
      };
    }

    try {
      const result =
        await this.foodOrderService.getOrderIDWiseDetails(order_id);

      if (result) {
        return {
          statusCode: 200,
          status: 'success',
          message: 'Order details fetched successfully',
          data: result,
        };
      } else {
        return {
          statusCode: 404,
          status: 'error',
          message: 'Order not found',
        };
      }
    } catch (error) {
      console.error('❌ Error in getOrderIDWiseDetails:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Something went wrong',
        error: error.message || error,
      };
    }
  }

  @Post('/vendor/get-restaurant-pending-payment-details')
  async getRestaurantPaymentDetails(@Body() body: any) {
    const { restaurant_id } = body;
    if (!restaurant_id) {
      return {
        statusCode: 400,
        status: 'error',
        message: 'Restaurant ID is required',
      };
    }
    try {
      const paymentDetails =
        await this.foodOrderService.getRestaurantPendingPaymentDetails(
          restaurant_id,
        );
      if (!paymentDetails) {
        return {
          statusCode: 404,
          status: 'error',
          message: 'No payment details found for this restaurant.',
        };
      }
      return {
        statusCode: 200,
        status: 'success',
        message: 'Payment details fetched successfully',
        data: paymentDetails,
      };
    } catch (error) {
      console.error('❌ Error in getRestaurantPaidPaymentDetails:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Something went wrong',
        error: error.message || error,
      };
    }
  }

  @Get('get-restaurant-pending-payment-list')
  async getRestaurantPendingPaymentList(@Query() query: any) {
    return await this.foodOrderService.getRestaurantPendingPaidPaymentDetails(
      query,
    );
  }

  // controller
  @Post('upload-restaurant-pending-payment-list')
  async uploadRestaurantPendingPaymentList(@Body() body: any) {
    return await this.foodOrderService.updateRestaurantPendingPaymentList(body);
  }

  @Post('get-restaurant-success-payment-list')
  async getRestaurantSuccessPaymentList(@Body() body: any) {
    return await this.foodOrderService.getRestaurantSuccessPaymentList(body);
  }

  @Post('get-vendor-success-payment-list')
  async getVendorSuccessPaymentList(@Body() body: any) {
    return await this.foodOrderService.getVendorSuccessPaymentList(body);
  }
}
