// src/customer/customer.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  HttpStatus,
  Query,
  Req,
} from '@nestjs/common';
import { CustomerService } from './customer.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { Public } from 'src/common/decorators/public.decorator';

@Controller('customers')
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}
  @Public() // This route is accessible without authentication
  @Post()
  async create(@Body() createCustomerDto: CreateCustomerDto) {
    return {
      statusCode: HttpStatus.CREATED,
      data: await this.customerService.create(createCustomerDto),
    };
  }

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
  @Get('detail')
  async customerDetail(@Req() request: Request) {
    const response = await this.customerService.detail(request);
    return { data: response };
  }
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.customerService.findOne(id),
    };
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
    @Req() req: Request,
  ) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.customerService.update(req, id, updateCustomerDto),
    };
  }

  @Delete(':id')
  async remove(@Req() req: Request, @Param('id') id: string) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.customerService.remove(req, id),
    };
  }

  @Public()
  @Post('send-otp')
  async sendOtp(
    @Body('phone') phone: string = null,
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
    @Body('phone') phone: string = null,
    @Body('email') email: string = null,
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

  @Post('change-password')
  async changePassword(
    @Body('phone') phone: string = null,
    @Body('oldPassword') oldPassword: string,
    @Body('newPassword') newPassword: string,
    @Body('email') email: string = null,
  ) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.customerService.changePassword(
        phone,
        oldPassword,
        newPassword,
        email,
      ),
    };
  }
  @Post('address')
  async addAddress( @Body() updateCustomerDto: UpdateCustomerDto,@Req() request: Request){
   let data= await this.customerService.addAddress(updateCustomerDto,request);
    return {
       statusCode:HttpStatus.OK,
       data:data
    }
 
  }
}
