import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) { }

  @Post()
  async create(@Body() createCartDto: CreateCartDto, @Req() req: any) {
    try {
      let data: any = await this.cartService.create(createCartDto, req.user.id);
      switch (data.key) {
        case 'CART_ALREADY_EXISTS':
          return {
            statusCode: 400,
            data: null,
            ststus: 'success',
            message: 'Cart already exist',
          };
        case 'EMPTY_CART':
          return {
            statusCode: 400,
            data: null,
            ststus: 'success',
            message: 'Cart is empty',
          };
        case 'EXPIRED_ITEMS':
          return {
            statusCode: 400,
            data: data,
            ststus: 'success',
            message: 'Cart item is unavailable',
          };

        default:
          return {
            statusCode: 200,
            status: 'success',
            data: data,
            message: 'Cart created successfully',
          };
      }
    } catch (err) {
      _500_error.data = err;
      return _500_error;
    }
  }

  @Get()
  findAll() {
    return this.cartService.findAll();
  }

  @Post('/get')
  async findOne(@Body() body: any, @Req() req: any) {
    try {
      // if(!body.restaurant_id){
      //    return {
      //      statusCode:400,
      //      data:null,
      //      status:"success",
      //      message:"Restaurant Id is required"
      //    }
      // }
      let data = await this.cartService.findOne(req.user.id);
      // console.log('c', data);

      if (!data || !data.food_item || data.food_item.length === 0) {
        return {
          statusCode: 200,
          data: null,
          status: 'success',
          message: 'No cart found',
        };
      }

      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Cart fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Post('/update')
  async update(@Body() updateCartDto: UpdateCartDto) {
    try {
      let data = await this.cartService.update(updateCartDto);
      if (data == 'CART_DELETED') {
        return {
          statusCode: 200,
          status: 'success',
          data: data,
          message: 'Cart deleted successfully',
        };
      } else if (data == 'CART_NOT_FOUND') {
        return {
          statusCode: 400,
          status: 'success',
          data: data,
          message: 'Cart not found',
        };
      }
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Cart updated successfully',
      };
    } catch (err) {
      console.log('🚀 ~ CartController ~ update ~ err:', err);
      _500_error.data = err;
      return _500_error;
    }
  }
  @Post('/delete')
  async remove(@Body() body: any) {
    try {
      let data = await this.cartService.remove(body.cart_id);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'cart deleted successfully',
      };
    } catch (err) { }
  }

  @Post('delete_items')
  async deleteCartItem(
    @Body() body: { cart_id: string; cart_item_id: string },
    @Req() req: any,
  ) {
    try {
      const userId = req.user?.id || req.headers['user_id'];
      console.log(req, ' this is the user')
      const { cart_id, cart_item_id } = body;
      console.log(cart_id, cart_item_id, userId, 'this is the dara fas')
      const result = await this.cartService.deleteCartItemById(
        userId,
        cart_id,
        cart_item_id,
      );

      return {
        statusCode: 200,
        data: result,
        message: 'Item removed from cart successfully',
        status: 'success',
      };
    } catch (error) {
      console.error('❌ Error:', error);
      return {
        statusCode: 500,
        data: null,
        message: error.message || 'Internal Server Error',
        status: 'error',
      };
    }
  }

  @Post('/apply-coupon')
  async applyCoupen(@Body() body: any) {
    try {
      if (!body.cart_id && !body.offer_id) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Cart id and Offer id is required',
        };
      }
      let data = await this.cartService.applyCoupen(body);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Coupon applied successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/customer-offers')
  async findCustomerOffers(
    @Body() body: { cart_id: string },
    @Req() req: any,
  ): Promise<any> {
    try {  
      const { cart_id } = body;
  
      if (!cart_id || typeof cart_id !== 'string') {
        return {
          statusCode: 400,
          data: null,
          status: 'error',
          message: 'Cart ID is required and must be a string',
        };
      }
  
      const userId = req.user?.id;
      const data = await this.cartService.findCustomerOffersById(cart_id, userId);
  
      const noOffers =
        (!data?.vendor_offers || data.vendor_offers.length === 0) &&
        (!data?.other_offers || data.other_offers.length === 0);
  
      if (noOffers) {
        return {
          statusCode: 200,
          data: null,
          status: 'success',
          message: 'No offers found for customer',
        };
      }
  
      return {
        statusCode: 200,
        data,
        status: 'success',
        message: 'Customer offers fetched successfully',
      };
    } catch (err) {
      console.error('Error fetching customer offers:', err);
      return {
        statusCode: 500,
        data: null,
        status: 'error',
        message: 'Internal server error',
      };
    }
  }
  


}
           