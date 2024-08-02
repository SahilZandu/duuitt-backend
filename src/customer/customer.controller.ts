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
  Query,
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
  async findAll(
    @Query('limit') limit: number = 10,
    @Query('page') page: number = 10,
    @Query('fields') fields?: string,
  ) {
    // Convert fields parameter to an array of fields
    const selectFields = fields ? fields.split(',') : undefined;

    const result = await this.customerService.findAll(
      +limit,
      +page,
      selectFields,
    );

    return {
      statusCode: HttpStatus.OK,
      data: result,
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
  async sendOtp(
    @Body('phone') phone: string,
    @Body('email') email: string = null,
  ) {
    return {
      statusCode: HttpStatus.ACCEPTED,
      data: await this.customerService.sendOtp(phone, email),
    };
  }

  @Public()
  @Post('verify-otp')
  async verifyOtp(
    @Body('phone') phone: string,
    @Body('email') email: string,
    @Body('otp') otp: number,
  ) {
    const customer = await this.customerService.verifyOtp(phone, email, otp);

    if (!customer) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'Invalid OTP or phone number.',
      };
    } else {
      return {
        stautsCode: HttpStatus.OK,
        message: 'OTP verified successfully',
      };
    }
  }
}
