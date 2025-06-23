import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Req,
} from '@nestjs/common';
import { FoodOrderService } from './food-order.service';
import { CreateFoodOrderDto } from './dto/create-food-order.dto';
import { UpdateFoodOrderDto } from './dto/update-food-order.dto';
import { RiderAcceptOrderDto } from 'src/order/dto/rider-accept-order.dto';
import { _500_error } from 'src/common/utilities/500';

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

  @Post('/update')
  async update(@Body() updateFoodOrderDto: UpdateFoodOrderDto) {
    try {
      const data: any = await this.foodOrderService.update(updateFoodOrderDto);
      if (data.key === 'ORDER_ACCEPTANCE_TIMEOUT') {
        return {
          statusCode: 400,
          status: 'error',
          message: 'Order acceptance timeout',
        };
      }
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Food order updated',
      };
    } catch (err) {
      return _500_error;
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

  // @Get('/repeated-order-list')
  // async RepeatOrder(@Body() body: any, @Req() req: any) {
  //   try {
  //     const data = await this.foodOrderService.RepeatOrderList(req.user.id);
  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       data: data,
  //       message: 'Repeated order list',
  //     };
  //   } catch (err) {
  //     return _500_error;
  //   }
  // }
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
}
