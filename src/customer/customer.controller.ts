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
  Request,
  UseGuards
} from '@nestjs/common';
import { CustomerService } from './customer.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { Public } from 'src/common/decorators/public.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
@Controller('customers')
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}
  @Public() // This route is accessible without authentication
  @Post()
  async create(@Body() createCustomerDto: CreateCustomerDto,@Req() request:Request) {
    try{
       if(!createCustomerDto.email && !createCustomerDto.phone){
          return {
            statusCode:400,
            data:null,
            status:"success",
            message:"Email/phone is required"
          }
       }
       let data=await this.customerService.create(createCustomerDto,request)
       if(data=="NO_PASSWORD"){
        return {
          statusCode:400,
          data:null,
          status:"success",
          message:"Password is required"
        }
       }
       return {
        "statusCode":200,
        "data": data,
        "status":"success",
        "message":"Otp has been sent successfully"
      };
    }
    catch(error){
     return {
        "statusCode":500,
        data:null,
        status:"faliure",
        message:"Something went wrong" 
     }
    }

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

  @Get('protected/customer-detail')
  async customerInfo(@Req() req: any) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.customerService.getLoggedInCustomerInfo(req),
    };
  }

  @Get('info/:id')
  async findOne(@Param('id') id: string) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.customerService.findOne(id),
    };
  }

  @Put('info/:id')
  async update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
  ) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.customerService.update(id, updateCustomerDto),
    };
  }

  @Delete('info/:id')
  async remove(@Param('id') id: string) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.customerService.remove(id),
    };
  }

  @Public()
  @Post('/send-otp')
  async sendOtp(
    @Body('phone') phone: number = null,
    @Body('email') email: string = null,
  ) {
    try{
       if(!phone && !email){
           return {
             "statusCode":400,
             status:"success",
             message:"Please provide either phone number or email",
             data:null
           }
       }
      let output=await this.customerService.sendOtp(phone, email)
      if(output){
        return {
          statusCode: 200,
          data:{otp:output} ,
          status:"success",
          message:"Otp sent successfully"
        }
      }
      else{
        return {
          statusCode: 200,
          data:null ,
          status:"success",
          message:"Customer does not exist"
        }
      }

    }
    catch(error){
      console.log(error);
      return {
         statusCode:500,
         status:"faliure",
         data:null,
         message:"Something went wrong"
      }
    }
;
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
      let data=await this.customerService.verifyOtp(request,phone, email, otp);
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
     return {
         "statusCode":500,
         data:null,
         status:"faliure",
         message:"Something went wrong"
     }
    }

  }
 @Public()
 @Post('/forget-password')
 async forgetPassword(@Body() body:{email:string}){
  try{
    let output ={
      statusCode:200,
      data:null,
      status:"success",
      message:""
  }
    if(!body.email){
       output.statusCode=400;
       output.message="Email is required";
       output.status="success"
       return output;
    }
    let data=await this.customerService.forgetPassword(body);
    if(data){
      output.data=data;
      output.message="Otp send successfully";
     }
     else{
      output.statusCode=400;
      output.message="User does not exist"
     }
     return output;
  }
  catch(error){
    return {
       statusCode:500,
       status:"faliure",
       data:null,
       messsage:"Something went wrong"
    }
  }
 }
  @Post('/change-password')
  async changePassword(
    @Body('oldPassword') oldPassword: string,
    @Body('newPassword') newPassword: string,
    @Body('email') email: string = null,
  ) {
    try{
      if(!oldPassword || !newPassword){
          return {
            statusCode:200,
            status:"faliure",
            data:null,
            message:"Old password or new password missing"
          }
      }
      if(oldPassword!=newPassword){
        return {
          statusCode:200,
          status:"faliure",
          data:null,
          message:"Old password and new password does not matched"
        }
      }
      let output=await this.customerService.changePassword(oldPassword,newPassword,email);
      if(output=='OLD_PASSWORD'){
        return {
          "statusCode":200,
          data:null,
          status:"faliure",
          message:"You can not reset old password"
        } 
      }
      if(output=="PASSWORD_UPDATED"){
           return {
            statusCode:200,
            data:null,
            status:"success",
            message:"Password updated successfully"
           }
      }
    }
    catch(error){
        return {
            statusCode:500,
            data:null,
            status:"faliure",
            message:"Something went wrong"
        }

  }

  }
  @Public()
  @Post('/update-password')
  async updatePassword(
    @Body('newPassword') newPassword: string,
    @Body('confirmPassword') confirmPassword: string,
    @Body('email') email: string = null,
  ) {
    try{
      if(!confirmPassword || !newPassword){
          return {
            statusCode:400,
            status:"faliure",
            data:null,
            message:"Password and confirm password required"
          }
      } 
      if(!email){
        return {
          statusCode:400,
          status:"faliure",
          data:null,
          message:"Email is required"
        }
      }
      if(confirmPassword!=newPassword){
        return {
          statusCode:400,
          status:"faliure",
          data:null,
          message:"Password and confirm password should be same"
        }
      }
      let output=await this.customerService.updatePassword(newPassword,confirmPassword,email);
     
      if(output=='NOT_EXIST'){
        return {
          "statusCode":400,
          data:null,
          status:"faliure",
          message:"Customer does not exist with given email"
        } 
      }
      if(output=='OLD_PASSWORD'){
        return {
          "statusCode":400,
          data:null,
          status:"faliure",
          message:"You cannot set old password"
        }
      }
      if(output=="PASSWORD_UPDATED"){
           return {
            statusCode:200,
            data:null,
            status:"success",
            message:"Password updated successfully"
           }
      }
    }
    catch(error){
        return {
            statusCode:500,
            data:error,
            status:"faliure",
            message:"Something went wrong"
        }

  }
}
  @Post('add-address')
  async addAddress(@Body() bodydata :{title:string,address:string,type:string}, @Req() request:Request){
    try{
         if(!bodydata.title || !bodydata.address){
             return {
               statusCode:200,
               data:null,
               status:"faliure",
               message:"Address is missing"
             }
         }
       let data=await this.customerService.addAddress(bodydata,request)
          return data;
      }
    catch(error){
       console.log("error",error);
      return error;

    }
  }
  @Post('getDistence')
  async getDistence( @Body() body: { lat1: number; long1: number; lat2: number; long2: number }){

    if(!body.lat1 || !body.long1 || !body.lat2 || !body.long2){
      return {
        statusCode:HttpStatus.BAD_REQUEST,
        "status":"faliure",
        message:"Customer/Rider lat/long missing",
        "data":[]
      }
    }
      let data=await this.customerService.getDistenceFromRider(body);
    return {
       "statusCode":HttpStatus.OK,
       data:data
    }
  }
  
}
