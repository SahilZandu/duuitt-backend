// src/contact/contact.controller.ts
import { Controller, Get, Put, Body, Post, HttpStatus } from '@nestjs/common';
import { ContactService } from './contact.service';
import { UpdateContactDto } from './dto/update-contact.dto';
import { Public } from 'src/common/decorators/public.decorator';
import { SetupSmallFoodOrderFeeDto } from './dto/setup-small-food-order-fee.dto';
import { SetupPlatformFreeGstDto } from './dto/setup-platform-fee-gst.dto';
import { SetupConfigDto } from './dto/setup-config.dto';

@Controller('contact')
export class ContactController {
  constructor(private readonly service: ContactService) {}

  @Public()
  @Get()
  async getContact() {
    try {
      const data = await this.service.getContact();

      return {
        statusCode: HttpStatus.OK,
        data,
        message: 'Support contact info fetched successfully',
        status: 'success',
      };
    } catch (error) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        data: null,
        message: error?.message || 'Something went wrong',
        status: 'error',
      };
    }
  }

  @Post()
  async updateContact(@Body() dto: UpdateContactDto) {
    try {
      const data = await this.service.updateContact(dto);
      return {
        statusCode: HttpStatus.OK,
        data,
        message: 'Support contact info updated successfully',
        status: 'success',
      };
    } catch (err) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        data: null,
        message: err.message || 'Update failed',
        status: 'error',
      };
    }
  }

  @Post('setup-platform-free-gst')
  async setupPlatformFreeGst(@Body() dto: SetupPlatformFreeGstDto) {
    try {
      const result = await this.service.setupPlatformFreeGst(dto);
      return {
        statusCode: HttpStatus.CREATED,
        data: result,
        message: 'Platform free GST setup successfully',
        status: 'success',
      };
    } catch (error) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        data: null,
        message: error?.message || 'Failed to setup platform free GST',
        status: 'error',
      };
    }
  }

  @Post('setup-small-food-order-fee')
  async setupSmallFoodOrderFee(@Body() dto: SetupSmallFoodOrderFeeDto) {
    try {
      const result = await this.service.setupSmallFoodOrderFee(dto);
      return {
        statusCode: HttpStatus.CREATED,
        data: result,
        message: 'Small order fee & minimum amount setup successfully',
        status: 'success',
      };
    } catch (error) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        data: null,
        message:
          error?.message || 'Failed to setup small order fee & minimum amount',
        status: 'error',
      };
    }
  }

  @Post('setup-config')
  async setupConfig(@Body() dto: SetupConfigDto) {
    try {
      const result = await this.service.setupConfig(dto);
      return {
        statusCode: HttpStatus.CREATED,
        data: result,
        message:
          'Configuration (MAX_FREE_RIDES, MIN_BALANCE_REQUIRED, MAX_DELIVERY_DISTANCE_KM) setup successfully',
        status: 'success',
      };
    } catch (error) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        data: null,
        message: error?.message || 'Failed to setup configuration',
        status: 'error',
      };
    }
  }
}
