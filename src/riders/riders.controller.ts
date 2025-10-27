import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  HttpStatus,
  Req,
  UploadedFile,
  UploadedFiles,
  BadRequestException,
  UseInterceptors,
  Request,
  UseGuards,
  Delete,
  HttpException,
  UsePipes, // add me
  ValidationPipe, //add me
} from '@nestjs/common';
import { RidersService } from './riders.service';
import { CreateRiderDto } from './dto/create-rider.dto';
import { UpdateRiderDto } from './dto/update-rider.dto';
import { Public } from 'src/common/decorators/public.decorator';
import {
  FileInterceptor,
  FileFieldsInterceptor,
} from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { _500_error } from 'src/common/utilities/500';
import { Roles } from '../common/decorators/roles/roles.decorator';
import { Role } from '../common/Enums/role.enum';
import { RolesGuard } from '../common/guards/roles/roles.guard';
import { RiderProfileDto } from './dto/rider-profile.dto';
import { BasicInfoDto } from './dto/basic-info.dto';
import { VehicalInfo } from './dto/vehical-info.dto';
import { plainToInstance } from 'class-transformer';
import { VehicleLicenseDto } from './dto/vehicle-license.dto';
import { ProfilePicDto } from './dto/profile-pic.dto';
import { AadharDto } from './dto/aadhar-info.dto';
import { PanDto } from './dto/pan-info.dto';
import { RcDto } from './dto/rcc.dto';
import { Pc } from './dto/pcc.dto';
import { VehicleInsuranceDto } from './dto/vehicle-insurance.dto';
import { CurrentLocation } from './dto/current-location.dto';
import { BankDetailDto } from './dto/bank-detail.dto';

import { validate } from 'class-validator';
import { CheckDeviceIdDto } from './dto/check-device-id.dto'; // the import statement for CheckDeviceIdDto
import { decryptPassword } from 'src/common/utilities/encrypting_&_decrypting_password';
import { AuthGuard } from '@nestjs/passport';
import { UpdateRiderStatusDto } from './dto/update-rider-status.dto';
import { S3Service } from 'src/aws-s3/s3.service';
import { memoryStorage } from 'multer';

@Controller('riders')
export class RidersController {
  constructor(
    private readonly ridersService: RidersService,
    private readonly s3Service: S3Service,
  ) {}
  /**********CREATE RIDER API**************/
  getDto(key) {
    switch (key) {
      case 'vehicle_info':
        return VehicalInfo;
      case 'vehicle_license':
        return VehicleLicenseDto;
      case 'profile_pic':
        return ProfilePicDto;
      case 'aadhar':
        return AadharDto;
      case 'pan':
        return PanDto;
      case 'rc':
        return RcDto;
      // case 'pcc':
      //   return Pc;
      case 'vehicle_insurance':
        return VehicleInsuranceDto;
      case 'bank_detail':
        return BankDetailDto;
    }
  }

  formatValidationErrors(errors) {
    return errors.map((error) => {
      // Gather messages from constraints
      const messages = Object.values(error.constraints || {});

      // Check for nested errors and recursively format them
      const children =
        error.children.length > 0
          ? this.formatValidationErrors(error.children)
          : [];

      return {
        property: error.property,
        messages,
        children, // Include any nested validation errors
      };
    });
  }

  @Public()
  @Post()
  async create(
    @Body() createRiderDto: CreateRiderDto,
    @Req() request: Request,
  ) {
    try {
      let obj = {
        statusCode: 400,
        data: null,
        status: 'failure',
        message: '',
      };

      // Check if either email or phone is provided
      if (!createRiderDto.email && !createRiderDto.phone) {
        return {
          statusCode: 400,
          status: 'failure',
          data: null,
          message: 'Email/Phone is required',
        };
      }

      // Check if password is required (only for email login)
      if (createRiderDto.email && !createRiderDto.password) {
        obj.message = 'Password is required';
        return obj;
      }

      // Check if phone or email is already registered (login process)
      const existingRider =
        await this.ridersService.checkIfExists(createRiderDto);

      if (existingRider) {
        // 🔒 Blocked account check
        if (existingRider?.is_blocked === true) {
          return {
            statusCode: 400,
            status: 'failure',
            data: null,
            message: 'Your account is blocked.',
          };
        }

        // ⏸️ Suspended account check
        if (existingRider?.is_suspended === true) {
          return {
            statusCode: 400,
            status: 'failure',
            data: null,
            message: `Your account is suspended.`,
          };
        }

        // If account is deactivated
        if (existingRider.is_deleted) {
          return {
            statusCode: 403,
            data: null,
            status: 'failure',
            message: 'Your account is deactivated',
          };
        }

        // Set `is_online` to true for existing riders
        // existingRider.is_online = true;
        await existingRider.save();

        // If email is provided, decrypt and compare the password
        if (createRiderDto.email && createRiderDto.password) {
          const decryptedPassword = await decryptPassword(
            existingRider.password,
            createRiderDto.password, // Use the password from the DTO
          );
          if (decryptedPassword !== createRiderDto.password) {
            return {
              statusCode: 400,
              status: 'failure',
              message: 'INVALID_PASSWORD',
              data: null,
            };
          }
        }

        // Return OTP if account exists
        const otp = await this.ridersService.sendOtp(
          existingRider.phone,
          existingRider.email,
        );
        return {
          statusCode: 200,
          status: 'success',
          message: 'OTP has been sent successfully',
          data: otp,
        };
      }

      // Create a new rider if no existing rider
      const data = await this.ridersService.create(createRiderDto, request);
      if (data === 'ACCOUNT_DEACTIVATED') {
        return {
          statusCode: 403,
          data: null,
          status: 'failure',
          message: 'Your account is deactivated',
        };
      }

      // Send OTP for new rider creation
      return {
        statusCode: 200,
        status: 'success',
        message: 'OTP has been sent successfully',
        data: data,
      };
    } catch (error) {
      console.log(error);
      return _500_error;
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

  @Get('/detail')
  async riderInfo(@Req() req: any) {
    const data = await this.ridersService.getLoggedInRiderInfo(req.user.id);

    if (data?.is_blocked === true) {
      return {
        statusCode: 401,
        data: null,
        status: 'error',
        message: 'Vendor account is blocked',
      };
    }

    if (data?.is_suspended === true) {
      return {
        statusCode: 401,
        data: null,
        status: 'error',
        message: 'Vendor account is suspended',
      };
    }

    return {
      statusCode: 200,
      data,
      status: 'success',
      message: 'success',
    };
  }

  @Post('update-basic-info')
  async UpdateBasicInfo(
    @Body() basicInfoDto: BasicInfoDto,
    @Req() request: any,
  ) {
    try {
      let data = await this.ridersService.updateBasicInfo(
        basicInfoDto,
        request.user.id,
      );

      if (data === 'EMAIL_EXISTS') {
        return {
          statusCode: 404,
          status: 'error',
          data: null,
          message: 'Email is already in use',
        };
      }

      if (data === 'PHONE_EXISTS') {
        return {
          statusCode: 404,
          status: 'error',
          data: null,
          message: 'Phone number is already in use',
        };
      }
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Rider profile updated successfully',
      };
    } catch (error) {
      console.log('error', error);
      return error;
      return _500_error;
    }
  }

  @Get('info/:id')
  async findOne(@Param('id') id: string) {
    return {
      statusCode: 200,
      data: await this.ridersService.findOne(id),
    };
  }

  @Post('update')
  async update(@Body() updateRiderDto: UpdateRiderDto, @Req() request: any) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.update(updateRiderDto, request.user.id),
    };
  }
  @Public()
  @Post('/forget-password')
  async forgetPassword(@Body() body: { email: string }) {
    try {
      let output = {
        statusCode: 200,
        data: null,
        status: 'success',
        message: '',
      };
      if (!body.email) {
        output.statusCode = 400;
        output.message = 'Email is required';
        output.status = 'success';
        return output;
      }
      let data = await this.ridersService.forgetPassword(body);
      if (data) {
        output.data = data;
        output.message = 'Otp send successfully';
      } else {
        output.statusCode = 400;
        output.message = 'User does not exist';
      }
      return output;
    } catch (error) {
      return {
        statusCode: 500,
        status: 'faliure',
        data: null,
        messsage: 'Something went wrong',
      };
    }
  }
  @Public()
  @Post('/send-otp')
  async sendOtp(
    @Body('phone') phone: number = null,
    @Body('email') email: string = null,
  ) {
    try {
      if (!phone && !email) {
        return {
          statusCode: 400,
          status: 'success',
          message: 'Please provide either phone number or email',
          data: null,
        };
      }
      let output = await this.ridersService.sendOtp(phone, email);
      if (output) {
        return {
          statusCode: 200,
          data: { otp: output },
          status: 'success',
          message: 'Otp sent successfully',
        };
      } else {
        return {
          statusCode: 200,
          data: null,
          status: 'success',
          message: 'Customer does not exist',
        };
      }
    } catch (error) {
      console.log(error);
      return {
        statusCode: 500,
        status: 'faliure',
        data: null,
        message: 'Something went wrong',
      };
    }
  }

  @Public()
  @Post('/verify-otp')
  async verifyOtp(
    @Body('phone') phone: number = null,
    @Body('email') email: string = null,
    @Body('otp') otp: number,
    @Body('device_id') deviceId: string, // Added device_id to body
    @Req() request: Request,
  ) {
    try {
      let obj = {
        statusCode: 400,
        data: null,
        status: 'success',
        message: '',
      };

      if (!otp) {
        obj.message = 'Otp is required';
        return obj;
      }

      let data = await this.ridersService.verifyOtp(
        request,
        phone,
        email,
        otp,
        deviceId,
      );

      if (data == 'NOT_EXIST') {
        obj.message = 'Rider does not exist';
        return obj;
      }
      if (data == 'INVALID_OTP') {
        obj.message = 'Otp is invalid';
        return obj;
      }
      if (data == 'OTP_EXPIRED') {
        obj.message = 'Otp has expired';
        return obj;
      }
      if (data == 'LIMIT_REACHED') {
        obj.message = 'Maximum otp attempts reached. Please resend OTP';
        return obj;
      }
      if (data == 'OTP_VERIFIED') {
        obj.statusCode = 200;
        obj.message = 'Otp verified.';
        return obj;
      }
      if (data == 'faliure') {
        obj.message = 'Something went wrong';
        return obj;
      } else {
        obj.data = data;
        obj.statusCode = 200;
        obj.message = 'Logged in successfully';
        return obj;
      }
      return obj;
    } catch (error) {
      console.log(error);
      return {
        statusCode: 500,
        data: null,
        status: 'failure',
        message: 'Something went wrong',
      };
    }
  }

  // @Roles(Role.RIDER)
  // @UseGuards(RolesGuard)
  // @Post('update-rider')
  // @UseInterceptors(
  //   FileFieldsInterceptor([{ name: 'front' }, { name: 'back' }], {
  //     storage: diskStorage({
  //       destination: (request: any, file, callback) => {
  //         const { key, ...data } = request.body;
  //         let uploadPath = '';
  //         switch (key) {
  //           case 'vehicle_license':
  //             uploadPath = `./public/uploads/rider/${request.user.id}/documents/license/`;
  //             break;
  //           case 'profile_pic':
  //             uploadPath = `./public/uploads/rider/${request.user.id}/profile/`;
  //             break;
  //           case 'aadhaar':
  //             uploadPath = `./public/uploads/rider/${request.user.id}/documents/aadhar/`;
  //             break;
  //           case 'pan':
  //             uploadPath = `./public/uploads/rider/${request.user.id}/documents/pan/`;
  //             break;
  //           case 'rc':
  //             uploadPath = `./public/uploads/rider/${request.user.id}/documents/rc/`;
  //             break;
  //           case 'vehicle_insurance':
  //             uploadPath = `./public/uploads/rider/${request.user.id}/documents/insurance/`;
  //             break;
  //           case 'pcc':
  //             uploadPath = `./public/uploads/rider/${request.user.id}/documents/pcc/`;
  //             break;
  //           default:
  //             uploadPath = `./public/uploads/rider/documents/${request.user.id}/`;
  //         }
  //         if (!existsSync(uploadPath)) {
  //           mkdirSync(uploadPath, { recursive: true });
  //         }
  //         callback(null, uploadPath);
  //       },
  //       filename: (req, file, callback) => {
  //         const uniqueSuffix =
  //           Date.now() + '-' + Math.round(Math.random() * 1e9);
  //         const filename = `${file.fieldname}-${uniqueSuffix}${extname(file.originalname)}`;
  //         callback(null, filename);
  //       },
  //     }),
  //     fileFilter: (req, file, callback) => {
  //       const { key, ...data } = req.body;

  //       if (!file) {
  //         return callback(new BadRequestException('Image is required'), false);
  //       }
  //       if (
  //         key == 'vehicle_insurance' ||
  //         key == 'profile_pic' ||
  //         key == 'pcc'
  //       ) {
  //       }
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
  // async updateRider(
  //   @UploadedFiles() files,
  //   @Body() body: any,
  //   @Req() request: any,
  // ) {
  //   try {
  //     const { key, ...data } = body;
  //     if (key == 'vehicle_insurance' || key == 'profile_pic' || key == 'pcc') {
  //       if (!files.front) {
  //         return {
  //           statusCode: 400,
  //           status: 'failure',
  //           data: null,
  //           message: 'Image  is required',
  //         };
  //       }
  //       key == 'profile_pic'
  //         ? (data.profile_pic = files.front[0].path)
  //         : (data.front = files.front[0].path);
  //     }
  //     if (
  //       key == 'rc' ||
  //       key == 'pan' ||
  //       key == 'aadhar' ||
  //       key == 'vehicle_license'
  //     ) {
  //       const { front, back } = files;

  //       if (!front) {
  //         return {
  //           statusCode: 400,
  //           status: 'failure',
  //           data: null,
  //           message: 'Front image  is required',
  //         };
  //       }
  //       if (!back) {
  //         return {
  //           statusCode: 400,
  //           status: 'failure',
  //           data: null,
  //           message: 'Back image  is required',
  //         };
  //       }
  //       if (front && back) {
  //         data.front = front[0].path;
  //         data.back = back[0].path;
  //       }
  //     }

  //     let dto: any = this.getDto(key);

  //     if (!dto) {
  //       let err = _500_error;
  //       err.statusCode = 400;
  //       return err;
  //     }
  //     let oWithKey: any = '';
  //     if (key != 'profile_pic') {
  //       oWithKey = { [key]: { ...data } };
  //     } else {
  //       oWithKey = { [key]: data[key] };
  //     }
  //     const dtoInstance = plainToInstance(dto, oWithKey);

  //     const errors = await validate(dtoInstance);
  //     if (errors && errors.length > 0) {
  //       const firstConstraintKey = Object.keys(
  //         errors[0].children[0].constraints,
  //       )[0];
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message: firstConstraintKey
  //           ? errors[0].children[0].constraints[firstConstraintKey]
  //           : null,
  //         status: 'faliure',
  //       };
  //     }
  //     let output = await this.ridersService.updateRider(
  //       dtoInstance,
  //       request.user.id,
  //       key,
  //     );
  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       data: output,
  //       message:
  //         key === 'profile_pic'
  //           ? 'Profile picture updated'
  //           : 'Vehicle information updated',
  //     };
  //   } catch (error) {
  //     console.log(error);
  //     return _500_error;
  //   }
  // }

  @Roles(Role.RIDER)
  @UseGuards(RolesGuard)
  @Post('update-rider')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'front', maxCount: 1 },
        { name: 'back', maxCount: 1 },
        { name: 'profile_pic', maxCount: 1 },
        { name: 'vehicle_insurance', maxCount: 1 },
        { name: 'pcc', maxCount: 1 },
      ],
      {
        storage: memoryStorage(),
        fileFilter: (req, file, callback) => {
          if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
            return callback(
              new BadRequestException('Only image files are allowed!'),
              false,
            );
          }
          callback(null, true);
        },
        limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
      },
    ),
  )
  // async updateRider(
  //   @UploadedFiles()
  //   files: {
  //     front?: Express.Multer.File[];
  //     back?: Express.Multer.File[];
  //     profile_pic?: Express.Multer.File[];
  //     vehicle_insurance?: Express.Multer.File[];
  //     pcc?: Express.Multer.File[];
  //   },
  //   @Body() body: any,
  //   @Req() request: any,
  // ) {
  //   try {
  //     const { key, ...data } = body;

  //     // --- Single image fields ---
  //     if (['profile_pic', 'vehicle_insurance', 'pcc'].includes(key)) {
  //       const file = files[key]?.[0];
  //       if (!file) {
  //         return {
  //           statusCode: 400,
  //           status: 'failure',
  //           data: null,
  //           message: `${key} image is required`,
  //         };
  //       }

  //       const uploaded = await this.s3Service.uploadFile(
  //         file,
  //         `rider/${request.user.id}/${key}`,
  //       );

  //       if (key === 'profile_pic') {
  //         data.profile_pic = uploaded.url;
  //       } else {
  //         data.front = uploaded.url;
  //       }
  //     }

  //     // --- Dual image fields ---
  //     if (['rc', 'pan', 'aadhar', 'vehicle_license'].includes(key)) {
  //       const front = files.front?.[0];
  //       const back = files.back?.[0];

  //       if (!front) {
  //         return {
  //           statusCode: 400,
  //           status: 'failure',
  //           data: null,
  //           message: 'Front image is required',
  //         };
  //       }
  //       if (!back) {
  //         return {
  //           statusCode: 400,
  //           status: 'failure',
  //           data: null,
  //           message: 'Back image is required',
  //         };
  //       }

  //       const uploadedFront = await this.s3Service.uploadFile(
  //         front,
  //         `rider/${request.user.id}/${key}`,
  //       );
  //       const uploadedBack = await this.s3Service.uploadFile(
  //         back,
  //         `rider/${request.user.id}/${key}`,
  //       );

  //       data.front = uploadedFront.url;
  //       data.back = uploadedBack.url;
  //     }

  //     // --- DTO Validation ---
  //     const dto = this.getDto(key);
  //     if (!dto) {
  //       return {
  //         statusCode: 400,
  //         status: 'failure',
  //         data: null,
  //         message: 'Invalid key',
  //       };
  //     }

  //     const oWithKey =
  //       key !== 'profile_pic' ? { [key]: { ...data } } : { [key]: data[key] };

  //     const dtoInstance: object = plainToInstance(dto as any, oWithKey);
  //     const errors = await validate(dtoInstance as object);

  //     if (errors.length > 0) {
  //       const firstConstraintKey = Object.keys(
  //         errors[0].children?.[0]?.constraints || {},
  //       )[0];
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message:
  //           errors[0].children?.[0]?.constraints?.[firstConstraintKey] ||
  //           'Validation failed',
  //         status: 'failure',
  //       };
  //     }

  //     // --- Save to DB ---
  //     const output = await this.ridersService.updateRider(
  //       dtoInstance,
  //       request.user.id,
  //       key,
  //     );

  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       data: output,
  //       message:
  //         key === 'profile_pic'
  //           ? 'Profile picture updated'
  //           : 'Vehicle information updated',
  //     };
  //   } catch (error) {
  //     console.error(error);
  //     return {
  //       statusCode: 500,
  //       status: 'failure',
  //       data: null,
  //       message: 'Internal server error',
  //     };
  //   }
  // }
  async updateRider(
    @UploadedFiles()
    files: {
      front?: Express.Multer.File[];
      back?: Express.Multer.File[];
      profile_pic?: Express.Multer.File[];
      vehicle_insurance?: Express.Multer.File[];
      pcc?: Express.Multer.File[];
    },
    @Body() body: any,
    @Req() request: any,
  ) {
    try {
      const { key, ...data } = body;

      // 🆕 Early validation before S3 upload (save time if invalid)
      const dto = this.getDto(key);
      if (!dto) {
        return {
          statusCode: 400,
          status: 'failure',
          data: null,
          message: 'Invalid key',
        };
      }

      // --- Single image fields ---
      if (['profile_pic', 'vehicle_insurance', 'pcc'].includes(key)) {
        const file = files[key]?.[0];
        if (!file) {
          return {
            statusCode: 400,
            status: 'failure',
            data: null,
            message: `${key} image is required`,
          };
        }

        // 🆕 Upload S3 (this is the bottleneck - consider background job)
        const uploaded = await this.s3Service.uploadFile(
          file,
          `rider/${request.user.id}/${key}`,
        );

        if (key === 'profile_pic') {
          data.profile_pic = uploaded.url;
        } else {
          data.front = uploaded.url;
        }
      }

      // --- Dual image fields ---
      if (['rc', 'pan', 'aadhar', 'vehicle_license'].includes(key)) {
        const front = files.front?.[0];
        const back = files.back?.[0];

        if (!front || !back) {
          return {
            statusCode: 400,
            status: 'failure',
            data: null,
            message: !front
              ? 'Front image is required'
              : 'Back image is required',
          };
        }

        // 🆕 Upload both in parallel (saves ~50% time)
        const [uploadedFront, uploadedBack] = await Promise.all([
          this.s3Service.uploadFile(front, `rider/${request.user.id}/${key}`),
          this.s3Service.uploadFile(back, `rider/${request.user.id}/${key}`),
        ]);

        data.front = uploadedFront.url;
        data.back = uploadedBack.url;
      }

      // --- DTO Validation ---
      const oWithKey =
        key !== 'profile_pic' ? { [key]: { ...data } } : { [key]: data[key] };

      const dtoInstance: object = plainToInstance(dto as any, oWithKey);
      const errors = await validate(dtoInstance as object);

      if (errors.length > 0) {
        // 🆕 Simplified error extraction (faster)
        const firstError = errors[0].children?.[0];
        const constraints = firstError?.constraints || {};
        const firstConstraintKey = Object.keys(constraints)[0];

        return {
          statusCode: 400,
          data: null,
          message: constraints[firstConstraintKey] || 'Validation failed',
          status: 'failure',
        };
      }

      // --- Save to DB ---
      const output = await this.ridersService.updateRider(
        dtoInstance,
        request.user.id,
        key,
      );

      return {
        statusCode: 200,
        status: 'success',
        data: output,
        message:
          key === 'profile_pic'
            ? 'Profile picture updated'
            : 'Vehicle information updated',
      };
    } catch (error) {
      console.error(error);
      return {
        statusCode: 500,
        status: 'failure',
        data: null,
        message: 'Internal server error',
      };
    }
  }

  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Post('admin/update-status')
  async updateRiderStatus(
    @Body()
    body: {
      rider_id: string;
      status: 'pending' | 'approved' | 'declined';
      key: string;
      reason?: string;
    },
  ) {
    try {
      const result = await this.ridersService.updateRiderStatus(
        body.rider_id,
        body.status,
        body.key,
        body.reason,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: result,
        message: `Rider request status updated to ${body.status}`,
      };
    } catch (error) {
      console.log(error);
      return {
        statusCode: 500,
        status: 'failure',
        message: 'Internal server error',
      };
    }
  }

  @Public()
  @Post('/update-password')
  async updatePassword(
    @Body('newPassword') newPassword: string,
    @Body('confirmPassword') confirmPassword: string,
    @Body('email') email: string = null,
    @Body('old_password') old_password: string = null,
  ) {
    try {
      if (!confirmPassword || !newPassword) {
        return {
          statusCode: 200,
          status: 'failure',
          data: null,
          message: 'Password and confirm password required',
        };
      }

      if (!email) {
        return {
          statusCode: 400,
          status: 'failure',
          data: null,
          message: 'Email is required',
        };
      }

      if (confirmPassword !== newPassword) {
        return {
          statusCode: 400,
          status: 'failure',
          data: null,
          message: 'Password and confirm password should be same',
        };
      }

      const output = await this.ridersService.updatePassword(
        newPassword,
        confirmPassword,
        email,
        old_password,
      );
      console.log(output, 'this sis the output data');

      // Output is string if an error message, or object if success
      if (typeof output === 'string') {
        if (output === 'NOT_EXIST') {
          return {
            statusCode: 400,
            data: null,
            status: 'failure',
            message: 'Customer does not exist with given email',
          };
        }

        if (output === 'Mismatch_old_password') {
          return {
            statusCode: 400,
            data: null,
            status: 'failure',
            message: 'Your oldpassword does not match',
          };
        }
        if (output === 'OLD_PASSWORD') {
          return {
            statusCode: 400,
            data: null,
            status: 'failure',
            message: 'You cannot set old password',
          };
        }
      } else {
        // ✅ Handle success responses
        if (output.status === 'PASSWORD_UPDATED') {
          return {
            statusCode: 200,
            data: output.data,
            status: 'success',
            message: 'Password updated successfully',
          };
        }

        if (output.status === 'PASSWORD_SET') {
          return {
            statusCode: 200,
            data: output.data,
            status: 'success',
            message: 'Password set successfully',
          };
        }
      }
    } catch (error) {
      console.log(error);
      return {
        statusCode: 500,
        data: null,
        status: 'failure',
        message: 'Something went wrong',
      };
    }
  }

  // @Post('documents/:riderId')
  // @UseInterceptors(
  //   FileInterceptor('file', {
  //     storage: diskStorage({
  //       destination: (req, file, callback) => {
  //         const uploadPath = './uploads/documents';

  //         // Check if the directory exists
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
  // async uploadDocument(
  //   @Param('riderId') riderId: string,
  //   @Query('documentType') documentType: string,
  //   @Query('fileType') fileType: 'front' | 'back' | 'single',
  //   @UploadedFile() file: Express.Multer.File,
  // ) {
  //   if (!file) {
  //     throw new BadRequestException('File is required');
  //   }

  //   return {
  //     statusCode: 200,
  //     data: await this.ridersService.uploadDocumentFile(
  //       riderId,
  //       documentType,
  //       fileType,
  //       file,
  //     ),
  //   };
  // }

  @Post('documents/:riderId')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(), // store in memory temporarily
      fileFilter: (req, file, callback) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
          return callback(
            new BadRequestException('Only image files are allowed!'),
            false,
          );
        }
        callback(null, true);
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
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

    // Upload file to S3
    const uploaded = await this.s3Service.uploadFile(file);

    // Pass the full S3 URL to the service
    const result = await this.ridersService.uploadDocumentFile(
      riderId,
      documentType,
      fileType,
      uploaded.url, // full S3 URL
    );

    return {
      statusCode: 200,
      data: result,
    };
  }

  @Post('online')
  async online(@Req() request: any, @Body() body: { is_online: boolean }) {
    try {
      const riderId = request.user?.id;
      const { is_online } = body;

      if (typeof is_online !== 'boolean') {
        return {
          statusCode: 400,
          status: 'error',
          message: 'Invalid value for is_online. Must be true or false.',
          data: null,
        };
      }

      const data = await this.ridersService.online(riderId, is_online);

      if (!data) {
        return {
          statusCode: 404,
          status: 'error',
          message: 'Rider not found',
          data: null,
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        message: `Rider is now ${is_online ? 'online' : 'offline'}`,
        data: data,
      };
    } catch (error) {
      console.error('❌ Rider online status update failed:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Internal server error',
        data: null,
      };
    }
  }

  @Get('/orders')
  async AllOrders(@Body() type: string) {
    try {
      let data = await this.ridersService.AllOrders();
      return {
        statusCode: 200,
        data: data,
        messsage: 'success',
        status: 'success',
      };
    } catch (error) {
      return {
        statusCode: 500,
        data: null,
        status: 'faliure',
        message: 'Something went wrong',
      };
    }
  }

  // @Roles(Role.RIDER)
  // @UseGuards(RolesGuard)
  // @Post('update-profile')
  // @UseInterceptors(
  //   FileInterceptor('profile_pic', {
  //     storage: diskStorage({
  //       destination: (req: any, file, callback) => {
  //         const uploadPath =
  //           './public/uploads/rider/' + req.user.id + '/profile';
  //         if (!existsSync(uploadPath)) {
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
  // async updateProfile(
  //   @Body() riderProfileDto: RiderProfileDto,
  //   @Req() request: any,
  //   @UploadedFile() file: Express.Multer.File,
  // ) {
  //   try {
  //     riderProfileDto.profile_pic = file ? file.path : null;
  //     let data = await this.ridersService.updateProfile(
  //       riderProfileDto,
  //       request.user.id,
  //     );
  //     let obj = {
  //       statusCode: 400,
  //       message: '',
  //       status: 'success',
  //       data: null,
  //     };
  //     if (data == 'EMAIL_EXIST') {
  //       obj.message = 'Email already exist';
  //       return obj;
  //     }
  //     if (data == 'PHONE_EXIST') {
  //       obj.message = 'Phone already exist';
  //       return obj;
  //     }
  //     obj.message = 'Profile updated succesfully';
  //     obj.data = data;
  //     obj.statusCode = 200;
  //     return obj;
  //   } catch (error) {
  //     return _500_error;
  //   }
  // }

  @Roles(Role.RIDER)
  @UseGuards(RolesGuard)
  @Post('update-profile')
  @UseInterceptors(
    FileInterceptor('profile_pic', {
      storage: memoryStorage(), // store file temporarily in memory
      fileFilter: (req, file, callback) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
          return callback(
            new BadRequestException('Only image files are allowed!'),
            false,
          );
        }
        callback(null, true);
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    }),
  )
  async updateProfile(
    @Body() riderProfileDto: RiderProfileDto,
    @Req() request: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    try {
      // Upload file to S3 if provided
      if (file) {
        const uploaded = await this.s3Service.uploadFile(file);
        riderProfileDto.profile_pic = uploaded.url; // full S3 URL
      }

      const data = await this.ridersService.updateProfile(
        riderProfileDto,
        request.user.id,
      );

      const obj = {
        statusCode: 200,
        message: 'Profile updated successfully',
        status: 'success',
        data: null,
      };

      if (data === 'EMAIL_EXIST') {
        return { ...obj, statusCode: 400, message: 'Email already exists' };
      }

      if (data === 'PHONE_EXIST') {
        return { ...obj, statusCode: 400, message: 'Phone already exists' };
      }

      obj.data = data;
      return obj;
    } catch (error) {
      console.error(error);
      return {
        statusCode: 500,
        message: 'Internal server error',
        status: 'failure',
        data: error,
      };
    }
  }

  @Delete('info/:id')
  async remove(@Param('id') id: string) {
    try {
      const deletedRider = await this.ridersService.remove(id);

      if (!deletedRider) {
        return {
          statusCode: 404,
          status: 'failure',
          data: null,
          message: 'Rider not found',
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        data: deletedRider,
        message: 'Rider deleted successfully',
      };
    } catch (error) {
      console.log('error', error);
      return {
        statusCode: 500,
        status: 'failure',
        data: null,
        message: 'An error occurred while deleting the Rider',
      };
    }
  }

  @UseGuards(RolesGuard)
  @Roles(Role.CUSTOMER, Role.ADMIN)
  @Get('avaialble')
  async Available() {
    try {
      let data = await this.ridersService.getAvailaleRiders();
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Available riders',
      };
    } catch (error) {
      return _500_error;
    }
  }

  @Post('update-current-location')
  async updateCurrentLocation(
    @Req() request: any,
    @Body() currentLocation: CurrentLocation,
  ) {
    try {
      let data = await this.ridersService.updateLocation(
        request.user.id,
        currentLocation,
      );
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'success',
      };
    } catch (err) {
      return _500_error;
    }
  }

  // //   Check Device Id after login
  // @Post('check-device-id')
  // @Roles(Role.RIDER)
  // @UseGuards(RolesGuard)
  // @UsePipes(new ValidationPipe({ whitelist: true })) // Validate the incoming data
  // async checkDeviceId(@Body() body: CheckDeviceIdDto, @Req() request: any) {
  //   const { device_id } = body;

  //   const response = await this.ridersService.checkDeviceId(
  //     request.user.id,
  //     device_id,
  //   );

  //   if (response.status === 'failure') {
  //     return {
  //       statusCode: 401,
  //       message: response.message,
  //       status: 'failure',
  //       data: response.rider_info,
  //     };
  //   }

  //   return {
  //     statusCode: HttpStatus.OK,
  //     data: response,
  //     status: 'success',
  //     message: response.message,
  //     rider_info: response.rider_info,
  //   };
  // }
  @Post('check-device-id')
  @Roles(Role.RIDER)
  @UseGuards(RolesGuard)
  @UsePipes(new ValidationPipe({ whitelist: true }))
  async checkDeviceId(@Body() body: CheckDeviceIdDto, @Req() request: any) {
    try {
      const { device_id } = body;

      const response = await this.ridersService.checkDeviceId(
        request.user.id,
        device_id,
      );

      if (response.status === 'failure') {
        // Return 401 for failure
        return {
          statusCode: 401,
          status: 'failure',
          message: response.message,
          data: {
            statusCode: 401,
            status: 'failure',
            message: response.message,
            rider_info: response.rider_info || null,
          },
        };
      }

      // Success response
      return {
        statusCode: 200,
        status: 'success',
        message: response.message,
        data: {
          statusCode: 200,
          status: 'success',
          message: response.message,
          rider_info: response.rider_info || null,
          approved_docs: response.data || null,
        },
      };
    } catch (error) {
      // Always return 401 for errors, not 500
      const message = error?.message || 'Something went wrong';
      return {
        statusCode: 401,
        status: 'failure',
        message,
        data: {
          statusCode: 401,
          status: 'failure',
          message,
          rider_info: null,
        },
      };
    }
  }

  @Post('/logout')
  @UseGuards(AuthGuard('jwt')) // If you're using JWT AuthGuard
  async logout(@Req() request: any) {
    return this.ridersService.logout(request.user);
  }

  @Post('/change-rider-status')
  async changeRiderStatus(@Body() statusDto: UpdateRiderStatusDto) {
    return this.ridersService.changeRiderStatus(statusDto);
  }

  @Post('update-rider-lat-lng')
  async updateRiderLatLng(
    @Body() body: { rider_id: string; lat: number; lng: number },
  ) {
    try {
      const { rider_id, lat, lng } = body;
      const data = await this.ridersService.updateRiderLatLng(
        rider_id,
        lat,
        lng,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Rider latitude and longitude updated successfully',
      };
    } catch (error) {
      console.log('error', error);
      return {
        statusCode: 500,
        status: 'failure',
        data: null,
        message:
          'An error occurred while updating rider latitude and longitude',
      };
    }
  }
}
