import {UseInterceptors, Controller, Get, Post, Body, Patch, Param, Delete ,Req,BadRequestException,  UploadedFile} from '@nestjs/common';
import { VendorService } from './vendor.service';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { CreateTeamDto } from './dto/craete-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { UpdateVendorDto } from './dto/update-vendor.dto';
import { _500_error } from 'src/common/utilities/500';
import { Public } from 'src/common/decorators/public.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { existsSync, mkdirSync } from 'fs';
import { extname } from 'path';
import { VendorProfileDto } from './dto/vendor-profile.dto';
import { TeamService } from './team.service';
@Controller('vendor')
export class VendorController {
  constructor(private readonly vendorService: VendorService,
    private readonly teamService:TeamService
  ) {}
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
     let data=await this.vendorService.forgetPassword(body);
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
  @Public()
  @Post('/update-password')
  async updatePassword(
    @Body('newPassword') newPassword: string,
    @Body('confirmPassword') confirmPassword: string,
    @Body('email') email: string = null,
    @Body('otp') otp:number,
    @Req() request:any
  ) {
    try{
      if(!confirmPassword || !newPassword){
          return {
            statusCode:200,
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
      let output=await this.vendorService.updatePassword(newPassword,confirmPassword,email,otp,request);
     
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
      console.log(error);
     return _500_error

  }
}
@Post('update-profile')
@UseInterceptors(
  FileInterceptor('profile_pic', {
    storage: diskStorage({
      destination: (req:any, file, callback) => {
        const uploadPath = './public/uploads/vendor/'+req.user.id+'/profile';
        if (!existsSync(uploadPath)) {
          mkdirSync(uploadPath, { recursive: true });
        }
         
        callback(null, uploadPath);
      },
      filename: (req, file, callback) => {
        const uniqueSuffix =
          Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
        callback(null, filename);
      },
    }),
    fileFilter: (req, file, callback) => {
      if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
        return callback(
          new BadRequestException('Only image files are allowed!'),
          false,
        );
      }
      callback(null, true);
    },
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB file size limit
  }),
)
async updateProfile(@UploadedFile() file: Express.Multer.File,@Body() vendorProfileDto:VendorProfileDto,@Req() request:any){
  try{
   
    vendorProfileDto.profile_pic= file?file.path:null;
    let data=await this.vendorService.updateProfile(vendorProfileDto,request.user.id)
    let obj= {
      statusCode:400,
      message:"",
      "status":"success",
      data:null
     }
    if(data=="EMAIL_EXIST"){
       obj.message="Email already exist"
       return obj
      } 
    if(data=="PHONE_EXIST"){

       obj.message="Phone already exist"
      return obj
      }
     obj.message="Profile updated succesfully";
     obj.data=data;
     obj.statusCode=200
     return obj
  }
  catch(error){
    return _500_error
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
  @Post('add-team-member') 
  async addTeamMember(@Req() req:any,createTeamDto:CreateVendorDto){
    try{
      let data=await this.teamService.addTeamMember(createTeamDto, req.user.id);
       if(data=='ALREADY_EXIST'){
        return {
          statusCode:400,
          data:null,
          status:"success",
          message:"Team member already exist"
       }
       }
       else{
        return {
          statusCode:200,
          data:data,
          status:"success",
          message:"hello"
       }
       }

    }
    catch(err){
      return _500_error
    }

  }
  @Post('update-team-member')
   async updateTeamMember(updateTeamDto:UpdateTeamDto,@Req() req:any){
    try{
     let data = await this.teamService.updateTeamMember(updateTeamDto,req.user.id);
    
    }
    catch(err){
     return _500_error
    }

   }
}
