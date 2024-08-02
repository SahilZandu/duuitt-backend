// src/customer/customer.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import { CustomerService } from './customer.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CustomerAuthService } from '../auth/customer-auth.service';
import { Public } from 'src/common/decorators/public.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('customers')
export class CustomerController {
  constructor(
    private readonly customerService: CustomerService,
    private readonly customerAuthService: CustomerAuthService,
  ) {}

  @Public() // This route is accessible without authentication
  @Post()
  async create(@Body() createCustomerDto: CreateCustomerDto) {
    return {
      statusCode: HttpStatus.CREATED,
      data: await this.customerService.create(createCustomerDto),
    };
  }

  @UseGuards(JwtAuthGuard) // Protect this route with JWT authentication
  @Get()
  async findAll() {
    return {
      statusCode: HttpStatus.OK,
      data: await this.customerService.findAll(),
    };
  }

  @UseGuards(JwtAuthGuard) // Protect this route with JWT authentication
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.customerService.findOne(id),
    };
  }

  @UseGuards(JwtAuthGuard) // Protect this route with JWT authentication
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
  ) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.customerService.update(id, updateCustomerDto),
    };
  }

  @UseGuards(JwtAuthGuard) // Protect this route with JWT authentication
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.customerService.remove(id),
    };
  }

  @Public()
  @Post('send-otp')
  async sendOtp(@Body('phone') phone: string) {
    return {
      statusCode: HttpStatus.ACCEPTED,
      data: await this.customerService.sendOtp(phone),
    };
  }

  @Public()
  @Post('verify-otp')
  async verifyOtp(@Body('phone') phone: string, @Body('otp') otp: string) {
    const customer = await this.customerService.verifyOtp(phone, otp);

    if (!customer) {
      return {
        statusCode: HttpStatus.BAD_REQUEST, // Specific status code
        message: 'Invalid OTP or phone number.',
      };
    }

    const token = await this.customerAuthService.login(customer);

    return {
      statusCode: HttpStatus.OK, // You can set different status codes based on the condition
      customer: { id: customer.id, phone: customer.phone },
      token,
    };
  }
}
