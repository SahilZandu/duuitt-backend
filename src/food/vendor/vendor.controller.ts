import { Controller, Get, Post, Body, Patch, Param, Delete ,Req} from '@nestjs/common';
import { VendorService } from './vendor.service';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { UpdateVendorDto } from './dto/update-vendor.dto';
import { _500_error } from 'src/common/utilities/500';
import { Public } from 'src/common/decorators/public.decorator';
@Controller('vendors')
export class VendorController {
  constructor(private readonly vendorService: VendorService) {}
  @Public()
  @Post()
  async create(@Body() createVendorDto: CreateVendorDto) {
    try{
      if(!createVendorDto.email && !createVendorDto.phone){
        return {
          statusCode:400,
          data:null,
          status:"success",
          message:"Email/phone is required"
        }
     }
     
      let data= await this.vendorService.create(createVendorDto);
      if(data=="NO_PASSWORD"){
        return {
          statusCode:400,
          data:null,
          status:"success",
          message:"Password is required"
        }
       }
        return {
          staausCode:200,
          data:data,
          status:"success",
          message:"Otp has been sent successfully"
        }
    }
    catch(err){
       console.log(err);
      return _500_error;
    }

  }
  @Public()
  @Post('/verify-otp')
  async verifyOtp(
    @Body('phone') phone: number = null,
    @Body('email') email: string = null,
    @Body('otp') otp: number,
    @Req()   request:Request
  ) {
    try{
      let data=await this.vendorService.verifyOtp(request,phone, email, otp);
      let obj= {
        "statusCode": 400,
        "data":null ,
        "status":"success",
        "message":""
      };
      if(data=="NOT_EXIST"){
        obj.message="Customer does not exists";
        return obj;
      }
      if(data=="INVALID_OTP"){
         obj.message="Otp is invalid"
         return obj;
      }
      if(data=="OTP_EXPIRED"){
         obj.message="Otp has expired";
         return obj;
        }
      if(data=="LIMIT_REACHED"){
         obj.message="Maximum otp attempts reached. Please resend OTP"
         return obj;
        }
      if(data=="OTP_VERIFIED"){
        obj.statusCode=200
         obj.message='Otp verified.'
         return obj;
        }
      if(data=="faliure"){
         obj.message="Something went wrong"
      }
      else{
        obj.data=data;
        obj.statusCode=200;
        obj.message="Logged in successfully"
        return obj;
      }
      return obj;
    }
    catch(error){
      console.log(error);
     return {
         "statusCode":500,
         data:null,
         status:"faliure",
         message:"Something went wrong"
     }
    }

  }
  @Get()
  findAll() {
    return this.vendorService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.vendorService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateVendorDto: UpdateVendorDto) {
    return this.vendorService.update(+id, updateVendorDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.vendorService.remove(+id);
  }
}
