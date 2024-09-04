import {
  Controller,
  Get,
  Post,
  Req,
  Body,
  Patch,
  Param,
  Delete,
  HttpStatus,
} from '@nestjs/common';
import { ParcelService } from './parcel.service';
import { CreateParcelDto } from './dto/create-parcel.dto';
import { UpdateParcelDto } from './dto/update-parcel.dto';
@Controller('parcels')
export class ParcelController {
  constructor(private readonly parcelService: ParcelService) {}
  @Post()
  async create(
    @Body() createParcelDto: CreateParcelDto,
    @Req() request: Request,
  ) {
      let data = await this.parcelService.create(createParcelDto, request);
      return {
        statusCode: HttpStatus.OK,
        data: data,
        message:'Parcel created successfully'
      };
  }
  @Get()
  findAll() {
    return this.parcelService.findAll();
  }
  @Get('ofcustomer')
  async ParcelsOfCustomer(@Req() request:Request){
     try{
      let data= await this.parcelService.ParcelsOfCustomer(request);
       return {
          statusCode:HttpStatus.OK,
          data:data,
          status:"success",
          code:200,
          message:"Parcels retrieved successfully"
       } 
    }
     catch(error){
      console.log(error);
     }
    }
  // @Get(':id')
  // findOne(@Param('id') id: string) {
  //   return this.parcelService.findOne(+id);
  // }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateParcelDto: UpdateParcelDto) {
    return this.parcelService.update(+id, updateParcelDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.parcelService.remove(+id);
  }
  @Get('detail/:id')
  async detail(@Param('id') id:string, @Req() request:Request){

     let data= await this.parcelService.detail(id,request);
     return{
       statusCode:HttpStatus.OK,
       "data":data
     }
  }
}
