import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus,Req ,UseInterceptors, UseFilters, HttpException} from '@nestjs/common';
import { ParcelOrdersService } from './parcel-orders.service';
import { CreateParcelOrderDto } from './dto/create-parcel-order.dto';
import { UpdateParcelOrderDto } from './dto/update-parcel-order.dto';
import { CancelParcelOrderDto } from './dto/cancel-parcel-order.dto';
import { ObjectId } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import {HttpExceptionFilter} from "../common/http-exception-filter/http-exception-filter.filter"

@Controller('parcel-orders')
export class ParcelOrdersController {
  constructor(private readonly parcelOrdersService: ParcelOrdersService) {}

  @Post()
  async create(@Body() createParcelOrderDto: CreateParcelOrderDto,@Req() request:Request) {
    console.log("parcel order controller");
     let data = await this.parcelOrdersService.create(createParcelOrderDto,request);
     return {
        statusCode:HttpStatus.OK,
        data:data,
        status:"success",
        code:200,
        message:"success"
     }
    }

  @Get()
  findAll() {
    return this.parcelOrdersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.parcelOrdersService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateParcelOrderDto: UpdateParcelOrderDto) {
    return this.parcelOrdersService.update(+id, updateParcelOrderDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.parcelOrdersService.remove(+id);
  }
  @Get('detail/:id')
  async orderDetail(@Param('id') id:ObjectId , @Req() request:Request){
    try{
      let data= await this.parcelOrdersService.orderDetail(id,request)   
      return {
         statusCode:HttpStatus.OK,
         data:data
      }   
    }
    catch(error){

    }
  }
  @Post('cancel')
  async cancel(@Body() cancelParcelOrderDto:CancelParcelOrderDto,@Req() request:Request){
    try{
      await this.parcelOrdersService.cancelOrder(cancelParcelOrderDto,request);
      return {
        statusCode:HttpStatus.OK,
        data:[],
        status:"success",
        code:200,
        message:"Order canceled successsfully"
     }
    }
    catch(error){
      throw new BadRequestException(error.response);
    }

   }
}
