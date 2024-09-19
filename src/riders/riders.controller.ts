import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpStatus,
  Req,
  UploadedFile,
  BadRequestException,
  UseInterceptors,
  Request,
  UseGuards
} from '@nestjs/common';
import { RidersService } from './riders.service';
import { CreateRiderDto } from './dto/create-rider.dto';
import { UpdateRiderDto } from './dto/update-rider.dto';
import { Public } from 'src/common/decorators/public.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { _500_error } from 'src/common/utilities/500';
import {Roles} from "../common/decorators/roles/roles.decorator"
import {Role} from "../common/Enums/role.enum"
import {RolesGuard} from "../common/guards/roles/roles.guard"
import {RiderProfileDto} from "./dto/rider-profile.dto"
import {BasicInfoDto} from "./dto/basic-info.dto" 
import {VehicalInfo} from "./dto/vehical-info.dto"
import { plainToInstance } from 'class-transformer';
import {VehicleLicenseDto} from "./dto/vehicle-license.dto"
import { validate } from 'class-validator';
import {FileInterceptorConfig} from "src/common/validations/image"
@Controller('riders')
export class RidersController {
  constructor(private readonly ridersService: RidersService) {}
/**********CREATE RIDER API**************/
getDto(key){
  switch(key){
    case 'vehicle':
     return VehicalInfo
    case 'vehicle_license':
     return VehicleLicenseDto
    default:
      return null
  }
}   
@Public()
  @Post()
   async create(@Body() createRiderDto: CreateRiderDto,@Req() request:Request) {
    try{
      let obj={
        "statusCode":400,
        data:null,
        status:"faliure",
        "message":""
      }
      if(createRiderDto.email && !createRiderDto.password){
         obj.message= "Password is required";
         return obj;
      }
      if(!createRiderDto.email && !createRiderDto.phone){
         return {
           "statusCode":400,
           "sttaus":"faliure",
           data:null,
           message:"Email/Phone is required"
         }
      }
      return {
        statusCode:200,
        data: {"otp":await this.ridersService.create(createRiderDto,request)},
        message:"Otp has been sent successfully",
        status:"success"
      };
    }
    catch(error){
      return {
        "statusCode":200,
        data:null,
        status:"faliure",
        "message":"Something went wrong"
      }
    }

  }
/***********GET ALL RIDERS API***************************/
  @Get()
  async findAll(
    @Query('limit') limit: number = 10,
    @Query('page') page: number = 10,
    @Query('fields') fields?: string,
  ) {
    const selectFields = fields ? fields.split(',') : undefined;
    const result = await this.ridersService.findAll(
      +limit,
      +page,
      selectFields,
    );
    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  @Get('/rider-details')
  async riderInfo(@Req() req: Request) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.getLoggedInRiderInfo(req),
    };
  }
 
  @Post('update-basic-info')
  async UpdateBasicInfo(@Body() basicInfoDto:BasicInfoDto, @Req() request:any){
    try{

      let data=await this.ridersService.updateBasicInfo(basicInfoDto,request.user.id)
      if(data=='ALREADY_EXIST'){
          return {
            "statusCode":400,
            "status":"success",
            data:null,
            "message":"Email/Phone is already in use"

          }
      }
      return {
         statusCode:200,
         status:"success",
         data:data,
         message:"Rider profile updated successfully"
      }
    }
    catch(error){
      console.log("error",error);
      return error
      return _500_error;
    }

  }

  @Get('info/:id')
  async findOne(@Param('id') id: string) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.findOne(id),
    };
  }

  @Patch('/info/:id')
  async update(
    @Param('id') id: string,
    @Body() updateRiderDto: UpdateRiderDto,
  ) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.update(id, updateRiderDto),
    };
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
     let data=await this.ridersService.forgetPassword(body);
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
      let output=await this.ridersService.sendOtp(phone, email)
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
      let obj= {
        "statusCode": 400,
        "data":null ,
        "status":"success",
        "message":""
      };
      if(!otp){
         obj.message="Otp is required"
         return obj;
        }
      let data=await this.ridersService.verifyOtp(request,phone, email, otp);

      if(data=="NOT_EXIST"){
        obj.message="Rider does not exists";
        return obj;
      }
      if(data=="INVALID_OTP"){
         obj.message="Otp is invalid"
         return obj
      }
      if(data=="OTP_EXPIRED"){
         obj.message="Otp has expired";
         return obj
        }
      if(data=="LIMIT_REACHED"){
         obj.message="Maximum otp attempts reached. Please resend OTP"
         return obj
        }
      if(data=="OTP_VERIFIED"){
        obj.statusCode=200
         obj.message='Otp verified.'
         return obj
        }
      if(data=="faliure"){
         obj.message="Something went wrong"
         return obj
        }
      else{
        obj.data=data;
        obj.statusCode=200;
        obj.message="Logged in successfully"
        return obj;
      }
      return obj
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
  @Roles(Role.RIDER)
  @UseGuards(RolesGuard)  
  @Post('update-rider')
  // @UseInterceptors(
  //   FileInterceptor('file', {
  //     storage: diskStorage({
  //       destination: (req:any, file, callback) => {
  //         let uploadPath=""
  //         if(req.body.key=='vehicle_license'){
  //           uploadPath  = "./uploads/rider/"+req.user.id+"/documents/lisence/";
  //         }
  //         else{
  //            uploadPath = './uploads/rider/documents/'+req.user.id;
  //         }

  //         if (!existsSync(uploadPath)) {
  //           // Create the directory if it doesn't exist
  //           mkdirSync(uploadPath, { recursive: true });
  //         }
  //         callback(null, uploadPath);
  //       },
  //       filename: (req, file, callback) => {
  //         const uniqueSuffix =
  //           Date.now() + '-' + Math.round(Math.random() * 1e9);
  //         const ext = extname(file.originalname);
  //         const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
  //         callback(null, filename);
  //       },
  //     }),
  //     fileFilter: (req, file, callback) => {
  //       if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
  //         return callback(
  //           new BadRequestException('Only image files are allowed!'),
  //           false,
  //         );
  //       }
  //       callback(null, true);
  //     },
  //     limits: { fileSize: 5 * 1024 * 1024 }, // 5MB file size limit
  //   }),
  // )

  // @UseInterceptors(
  //   FileInterceptor('image1', FileInterceptorConfig(req.user.id, req.body.key)),
  // )
  // @UseInterceptors(
  //   FileInterceptor('image2', FileInterceptorConfig(req.user.id, req.body.key)),
  // )
  async updateRider(@Body() body:any, files: Express.Multer.File[], @Req() request:any){
    try{
      const { key, ...data } = body;
     let dto:any=this.getDto(key);
      if(!dto){
       let err=_500_error;
       err.statusCode=400;
       return err;
      }
      const dtoInstance = plainToInstance(dto, data);
      const errors = await validate(dtoInstance);
      if(errors && errors.length>0){
        const firstConstraintKey = Object.keys(errors[0].constraints)[0];
        return {
          statusCode:400,
          data:null,
          message:firstConstraintKey ? errors[0].constraints[firstConstraintKey] : null,
          status:"faliure"
        }
      }
      let output=await this.ridersService.updateRider(dtoInstance,request.user.id)
      return {
        statusCode:200,
        status:"success",
        data:output,
        message:"Vehicle information updated"
      }
    }
    catch(error){
      console.log(error);
     return _500_error;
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
      let output=await this.ridersService.updatePassword(newPassword,confirmPassword,email);
     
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
            data:null,
            status:"faliure",
            message:"Something went wrong"
        }

  }
}
  @Post('documents/:riderId')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req, file, callback) => {
          const uploadPath = './uploads/documents';

          // Check if the directory exists
          if (!existsSync(uploadPath)) {
            // Create the directory if it doesn't exist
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
  async uploadDocument(
    @Param('riderId') riderId: string,
    @Query('documentType') documentType: string,
    @Query('fileType') fileType: 'front' | 'back' | 'single',
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    return {
      statusCode:200,
      data: await this.ridersService.uploadDocumentFile(
        riderId,
        documentType,
        fileType,
        file,
      ),
    };
  }
  @Post('online')
  async  online(@Req() request:Request){
     try{
      let data=await  this.ridersService.online(request);
      return {
        "statusCode":HttpStatus.OK,
        "data":data,
        "status":"success",
        "message":""
      } 
    }
     catch(error){
      return error;
     }
  }
  @Get('/orders')
  async AllOrders(@Body() type:string){
    try{
      let data=this.ridersService.AllOrders();
        return {
           statusCode:200,
           data:data,
           messsage:"success",
           status:"success"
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

@Roles(Role.RIDER)
@UseGuards(RolesGuard)  
@UseInterceptors(
  FileInterceptor('file', {
    storage: diskStorage({
      destination: (req, file, callback) => {
        const uploadPath = './uploads/rider/profile';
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
@Post('update-profile')
async updateProfile(@Body() riderProfileDto:RiderProfileDto,@Req() request:any,@UploadedFile() file: Express.Multer.File){
  try{
    if (!file) {
      return {
        statusCode:400,
        status:"success",
        data:null,
        message:"File not found"
      }
    }
    riderProfileDto.profile_pic= file.path;
    let data=await this.ridersService.updateProfile(riderProfileDto,request.user.id)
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
     return obj
  }
  catch(error){
    return _500_error
  }

}

  // @Delete(':id')
  // async remove( @Param('id') id: string) { 
  //   return await this.ridersService.remove( id);
  // }
  @UseGuards(RolesGuard)
  @Roles(Role.CUSTOMER,Role.ADMIN)
  @Get('avaialble')
  async Available(){
    try{
         let data=await this.ridersService.getAvailaleRiders();
          return {
            statusCode:200,
            status:"success",
            data:data,
            message:"Available riders"
          }
        }
    catch(error){
      return _500_error;
    }
  }
}
