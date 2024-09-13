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
  Query
} from '@nestjs/common';
import { ParcelService } from './parcel.service';
import { CreateParcelDto } from './dto/create-parcel.dto';
import { UpdateParcelDto } from './dto/update-parcel.dto';
import {_500_error} from "../common/utilities/500"
@Controller('parcels')
export class ParcelController {
  constructor(private readonly parcelService: ParcelService) {}
  @Post()
  async create(
    @Body() createParcelDto: CreateParcelDto,
    @Req() request: Request,
  ) {
      try{
        let data = await this.parcelService.create(createParcelDto, request);
        return {
          statusCode: 200,
          data: data,
          message:'Parcel created successfully',
          status:"success"
        };
      }
      catch(error){
        return _500_error;
      }


  }
  @Get()
  findAll() {
    return this.parcelService.findAll();
  }
  @Get('ofuser')
  async ParcelsOfUser(@Req() request:any, 
  @Query('limit') limit: number = 10,
  @Query('page') page: number = 10,
  @Query('type') type:string){
    
     try{
       if(!type){
          return {
              statusCode:400,
              data:null,
              message:"Type should be customer or rider",
              status:"success"
            }
       }
       else{
         if(type!='customer' && type!='rider'){
          return {
            statusCode:400,
            data:null,
            message:"Type should be customer or rider",
            status:"success"
          }
         }
       }
      let data= await this.parcelService.ParcelsOfUser(request.user.id,type, +limit,
        +page);
       return {
          statusCode:HttpStatus.OK,
          data:data,
          status:"success",
          code:200,
          message:"Parcels retrieved successfully"
       } 
    }
     catch(error){
      return error
     }
}

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() request:any) {
  
    try{
       return {
          statusCode:200,
          status:"success",
          message:"Parcel information fetched successfully",
          data:await this.parcelService.findOne(id,request.user.id)
       }
    }
    catch(error){
      return _500_error
    }
  }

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
