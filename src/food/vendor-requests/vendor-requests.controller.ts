import { Controller, Get, Post, Body, Patch, Param, Delete,Req } from '@nestjs/common';
import { VendorRequestService } from './vendor-requests.service';
import { CreateVendorRequestDto } from './dto/create-vendor-request.dto';
import { UpdateVendorRequestDto } from './dto/update-vendor-request.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('admin/requests')
export class RequestsController {
  constructor(private readonly vendorrequestService: VendorRequestService) {}

  @Post()
  async create(@Body() createRequestDto: CreateVendorRequestDto,@Req() req:any) {
    try{
       let data =await this.vendorrequestService.create(createRequestDto,req.user_id);
        
      }
    catch(err){
       return _500_error
    }

  }

  @Get()
  async findAll() {
    try{
      let data= await this.vendorrequestService.findAll();
      return  {
         statusCode:200,
         data:data,
         status:"success",
         message:"Records fetched successfully"
      }
    }
    catch(err){
      console.log(err);
     return _500_error
    }

  }

  @Post('/edit')
  async findOne(@Body() body:{request_id:any}) {
    try{
      let data= await  this.vendorrequestService.findOne(body.request_id);
      return {
        statusCode:200,
        status:"success",
        data:data,
        message:"Request fetched successfully"
      }
    }
    catch(err){
      return _500_error
    }

  }

  @Post('/update')
  async update(@Body() body:{request_id:any,vendor_id:any,status:String}) {
    try{
      let data= await this.vendorrequestService.update(body);
      return {
        statusCode:200,
        status:"success",
        data:data,
        message:"Request status updated successfully"
      }
    }
    catch(err){
      return _500_error
    }

  }

  @Post('/delete')
  async remove(@Body() body:{request_id:any}) {
    try{
      let data= await this.vendorrequestService.remove(body.request_id);
      return {
        statusCode:200,
        status:"success",
        data:data,
        message:"Request deleted updated successfully"
      }
    }
    catch(err){
      return  _500_error
    }

  }
}
