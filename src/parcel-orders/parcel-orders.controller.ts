import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus,Req ,UseInterceptors, UseFilters} from '@nestjs/common';
import { ParcelOrdersService } from './parcel-orders.service';
import { CreateParcelOrderDto } from './dto/create-parcel-order.dto';
import { UpdateParcelOrderDto } from './dto/update-parcel-order.dto';
import { ObjectId } from 'typeorm';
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
  @Get('detail')
  async orderDetail(@Param('id') id:ObjectId ){
    try{
      let data= await this.parcelOrdersService.orderDetail(id)      
    }
    catch(error){

    }
  }
  @Get('cancel/:id')
  async cancel(@Param(':id') id:ObjectId){
    try{
      let data= await this.parcelOrdersService.cancelOrder(id);
      return {
        statusCode:HttpStatus.OK,
        data:data,
        status:"success",
        code:200,
        message:"Order canceled successsfully"
     }
    }
    catch(error){

    }

   }
}
