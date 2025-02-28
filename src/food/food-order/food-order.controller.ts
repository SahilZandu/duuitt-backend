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
      console.log(err)
      return _500_error;
    }
  }

  @Get()
  findAll() {
    try {
      return this.foodOrderService.findAll();
    } catch (err) {
      return _500_error;
    }
  }
@Post('/orders-of-restaurant')
async OrderOfRestaurant(@Body() body:any){
   try{
     let data=await  this.foodOrderService.OrderOfRestaurant(body.restaurant_id); 
      return {
        statusCode:200,
        status:"success",
        data:data,
        message:"Order fetched successfully"
      }
     
    }
   catch(err){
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
      const data = await this.foodOrderService.update(updateFoodOrderDto);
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
  remove(@Param('id') id: string) {
    try {
      return this.foodOrderService.remove(+id);
    } catch (err) {
      return _500_error;
    }
  }
  @Get('/repeated-order-list')
  async RepeatOrder(@Body() body: any, @Req() req: any) {
    try {
      const data = await this.foodOrderService.RepeatOrderList(req.user.id);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Repeated order list',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Get('/recomended-items')
  async RecomendedOrder() {
    try {
      const data = await this.foodOrderService.RecomendedOrder();
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Recommended orders fetched',
      };
    } catch (err) {
      return _500_error;
    }
  }
}
