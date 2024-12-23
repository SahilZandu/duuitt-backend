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
     return _500_error
    }

  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.vendorrequestService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateRequestDto: UpdateVendorRequestDto) {
    return this.vendorrequestService.update(+id, updateRequestDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.vendorrequestService.remove(+id);
  }
}
