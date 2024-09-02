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
  Request
} from '@nestjs/common';
import { RidersService } from './riders.service';
import { CreateRiderDto } from './dto/create-rider.dto';
import { UpdateRiderDto } from './dto/update-rider.dto';
import { Public } from 'src/common/decorators/public.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';
@Controller('riders')
export class RidersController {
  constructor(private readonly ridersService: RidersService) {}
/**********CREATE RIDER API**************/
  @Public()
  @Post()
  async create(@Body() createRiderDto: CreateRiderDto,@Req() request:Request) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.create(createRiderDto,request),
    };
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

  @Get('protected/rider-details')
  async riderInfo(@Req() req: Request) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.getLoggedInRiderInfo(req),
    };
  }

  @Get('info/:id')
  async findOne(@Param('id') id: string) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.findOne(id),
    };
  }

  @Patch('/info:id')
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
  @Post('protected/send-otp')
  async sendOtp(
    @Body('phone') phone: string = null,
    @Body('email') email: string = null,
  ) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.sendOtp(phone, email),
    };
  }

  @Public()
  @Post('protected/verify-otp')
  async verifyOtp(
    @Body('phone') phone: string = null,
    @Body('email') email: string = null,
    @Body('otp') otp: number = null,
  ) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.verifyOtp(phone, email, otp),
    };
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
      statusCode: HttpStatus.OK,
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
  @Post('add-address')
  async addAddress(@Body() bodydata :{title:string,address:string,type:string}, @Req() request:Request){
    try{
         console.log(bodydata);
         if(!bodydata.title || !bodydata.address){
             return {
               statusCode:200,
               data:null,
               status:"faliure",
               message:"Address is missing"
             }
         }
        
       let data=await this.ridersService.addAddress(bodydata,request)

          return data;

              
      }
    catch(error){
       console.log("error",error);
      return error;

    }
  }

  // @Delete(':id')
  // async remove( @Param('id') id: string) { 
  //   return await this.ridersService.remove( id);
  // }
}
