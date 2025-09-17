import {
  UseInterceptors,
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  BadRequestException,
  UploadedFile,
} from '@nestjs/common';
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
import { KycService } from './kycservice.service';
import { BankDetailDto } from './dto/bank-detail.dto';
import { FssaiDetailDto } from './dto/fssai-detail.dto';
import { GstnDetailDto } from './dto/gstn-detail.dto';
import { PanDetailDto } from './dto/pan-detail.dto';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { S3Service } from 'src/aws-s3/s3.service';
import { memoryStorage } from 'multer';

@Controller('vendor')
export class VendorController {
  constructor(
    private readonly vendorService: VendorService,
    private readonly teamService: TeamService,
    private readonly kycService: KycService,
    private readonly s3Service: S3Service,
  ) {}
  getDto(key) {
    switch (key) {
      case 'fssai_detail':
        return FssaiDetailDto;
      case 'bank_detail':
        return BankDetailDto;
      case 'gstn_detail':
        return GstnDetailDto;
      case 'pan_detail':
        return PanDetailDto;
        return null;
    }
  }
  @Public()
  @Post()
  async create(@Body() createVendorDto: CreateVendorDto) {
    try {
      if (
        !createVendorDto.email &&
        !createVendorDto.phone &&
        !createVendorDto.password
      ) {
        return {
          statusCode: 400,
          data: null,
          status: 'success',
          message: 'Email/phone/password is required',
        };
      }

      let data = await this.vendorService.create(createVendorDto);
      if (data == 'NO_PASSWORD') {
        return {
          statusCode: 400,
          data: null,
          status: 'success',
          message: 'Password is required',
        };
      }
      if (data == 'NOT_FOUND') {
        return {
          statusCode: 400,
          data: null,
          status: 'success',
          message: 'Record not found',
        };
      }

      if (data === 'DELETED_VENDOR') {
        return {
          statusCode: 400,
          data: null,
          status: 'error',
          message: 'Vendor account is deleted',
        };
      }

      if (data === 'SUSPENDED_VENDOR') {
        return {
          statusCode: 400,
          data: null,
          status: 'error',
          message: 'Vendor account is suspended',
        };
      }

      if (data === 'BLOCKED_VENDOR') {
        return {
          statusCode: 400,
          data: null,
          status: 'error',
          message: 'Vendor account is blocked',
        };
      }

      if (data === 'VENDOR_INVALID') {
        return {
          statusCode: 404,
          data: null,
          status: 'error',
          message:
            'The vendor account linked to your team member profile is either inactive, deleted, or KYC is not completed.',
        };
      }

      return {
        staausCode: 200,
        data: data,
        status: 'success',
        message: 'Otp has been sent successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }

  @Get('verify-firebase')
  async verifyFirebaseVendor(@Req() req: any) {
    try {
      const vendorId = req.user?.id;
      if (!vendorId) {
        return {
          statusCode: 400,
          status: 'error',
          message: 'Vendor ID not found in request',
        };
      }

      const result =
        await this.vendorService.verifyFirebaseConnection(vendorId);
      return {
        statusCode: 200,
        status: 'success',
        message: result.message,
        data: result.data,
      };
    } catch (error) {
      return {
        statusCode: 500,
        status: 'error',
        message: error.message || 'Failed to verify Firebase setup',
      };
    }
  }

  @Public()
  @Post('sign-up')
  async registerVendor(@Body() VendorProfileDto: VendorProfileDto) {
    try {
      const result = await this.vendorService.registerVendor(VendorProfileDto);

      return {
        statusCode: 200,
        data: result.data,
        status: 'success',
        message: 'OTP has been sent successfully',
        otp: result.otp,
      };
    } catch (err) {
      console.error(err);

      if (err.message === 'VENDOR_EXISTS') {
        return {
          statusCode: 409,
          data: null,
          status: 'error',
          message: 'Vendor already exists with this phone or email',
        };
      }

      return {
        statusCode: 500,
        data: null,
        status: 'error',
        message: 'Internal server error',
      };
    }
  }

  @Public()
  @Post('check-vendor-role-permission')
  async checkVendorRolePermission(
    @Body()
    body: {
      restaurant_id: string;
      teammember_id: string;
      roles: {
        id: number;
        name: string;
        active: boolean;
      };
      permissions: Array<{
        id: number;
        name: string;
        active: boolean;
      }>;
    },
  ) {
    try {
      const { restaurant_id, teammember_id, roles, permissions } = body;

      if (!restaurant_id || !teammember_id || !roles || !permissions) {
        return {
          statusCode: 400,
          data: null,
          status: 'failure',
          message: 'Missing required fields',
        };
      }

      const hasExactPermissionMatch =
        await this.vendorService.checkVendorRolePermission(
          teammember_id,
          roles,
          permissions,
        );

      if (hasExactPermissionMatch) {
        return {
          statusCode: 200,
          data: { verified: true },
          status: 'success',
          message: 'Permissions match successfully',
        };
      } else {
        return {
          statusCode: 403,
          data: null,
          status: 'error',
          message: 'Permission mismatch',
        };
      }
    } catch (err) {
      console.error(err);
      return {
        statusCode: 500,
        data: null,
        status: 'error',
        message: 'Internal server error',
      };
    }
  }

  @Public()
  @Post('/verify-otp')
  async verifyOtp(
    @Body('phone') phone: number = null,
    @Body('email') email: string = null,
    @Body('otp') otp: number,
    @Req() request: Request,
  ) {
    try {
      let data = await this.vendorService.verifyOtp(request, phone, email, otp);
      let obj = {
        statusCode: 400,
        data: null,
        status: 'success',
        message: '',
      };
      if (data == 'NOT_EXIST') {
        obj.message = 'Customer does not exists';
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
        status: 'faliure',
        message: 'Something went wrong',
      };
    }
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
      let data = await this.vendorService.forgetPassword(body);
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
  @Post('/update-password')
  async updatePassword(
    @Body('newPassword') newPassword: string,
    @Body('confirmPassword') confirmPassword: string,
    @Body('email') email: string = null,
    @Body('otp') otp: number,
    @Req() request: any,
  ) {
    try {
      if (!confirmPassword || !newPassword) {
        return {
          statusCode: 200,
          status: 'faliure',
          data: null,
          message: 'Password and confirm password required',
        };
      }
      if (!email) {
        return {
          statusCode: 400,
          status: 'faliure',
          data: null,
          message: 'Email is required',
        };
      }
      if (confirmPassword != newPassword) {
        return {
          statusCode: 400,
          status: 'faliure',
          data: null,
          message: 'Password and confirm password should be same',
        };
      }
      let output = await this.vendorService.updatePassword(
        newPassword,
        confirmPassword,
        email,
        otp,
        request,
      );

      if (output == 'NOT_EXIST') {
        return {
          statusCode: 400,
          data: null,
          status: 'faliure',
          message: 'Vendor does not exist with given email',
        };
      }
      if (output == 'OLD_PASSWORD') {
        return {
          statusCode: 400,
          data: null,
          status: 'faliure',
          message: 'You cannot set old password',
        };
      }
      if (output == 'PASSWORD_UPDATED') {
        return {
          statusCode: 200,
          data: null,
          status: 'success',
          message: 'Password updated successfully',
        };
      }
    } catch (error) {
      console.log(error);
      return _500_error;
    }
  }
  @Post('/change-password')
  async changePassword(
    @Body('oldPassword') oldPassword: string,
    @Body('newPassword') newPassword: string,
    @Body('confirmPassword') confirmPassword: string,
    @Req() request: any,
  ) {
    try {
      if (!oldPassword || !newPassword) {
        return {
          statusCode: 200,
          status: 'faliure',
          data: null,
          message: 'Old password or new password missing',
        };
      }
      if (confirmPassword != newPassword) {
        return {
          statusCode: 200,
          status: 'faliure',
          data: null,
          message: ' Password and confirm password does not matched',
        };
      }
      let output = await this.vendorService.changePassword(
        oldPassword,
        newPassword,
        confirmPassword,
        request.user.id,
      );
      if (output == 'OLD_PASSWORD') {
        return {
          statusCode: 200,
          data: null,
          status: 'faliure',
          message: 'You can not reset old password',
        };
      }
      if (output == 'PASSWORD_UPDATED') {
        return {
          statusCode: 200,
          data: null,
          status: 'success',
          message: 'Password updated successfully',
        };
      }
    } catch (error) {
      return {
        statusCode: 500,
        data: null,
        status: 'faliure',
        message: 'Something went wrong',
      };
    }
  }
  // @Post('update-profile')
  // @UseInterceptors(
  //   FileInterceptor('profile_pic', {
  //     storage: diskStorage({
  //       destination: (req: any, file, callback) => {
  //         const uploadPath =
  //           './public/uploads/vendor/' + req.user.id + '/profile';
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
  //   @UploadedFile() file: Express.Multer.File,
  //   @Body() vendorProfileDto: VendorProfileDto,
  //   @Req() request: any,
  // ) {
  //   try {
  //     vendorProfileDto.profile_pic = file ? file.path : null;
  //     let data = await this.vendorService.updateProfile(
  //       vendorProfileDto,
  //       request.user.id,
  //       request.user.user_type,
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
  //     _500_error.data = error;
  //     return _500_error;
  //     console.log(error);
  //     return _500_error;
  //   }
  // }

  @Post('update-profile')
  @UseInterceptors(
    FileInterceptor('profile_pic', {
      storage: memoryStorage(), // store in memory temporarily before uploading to S3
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
    @UploadedFile() file: Express.Multer.File,
    @Body() vendorProfileDto: VendorProfileDto,
    @Req() request: any,
  ) {
    try {
      // If a file is uploaded, send it to S3
      if (file) {
        const uploaded = await this.s3Service.uploadFile(file); // S3 upload service
        vendorProfileDto.profile_pic = uploaded.url; // store full S3 URL in DB
      }

      const data = await this.vendorService.updateProfile(
        vendorProfileDto,
        request.user.id,
        request.user.user_type,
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
        status: 'error',
        data: error,
      };
    }
  }

  @Post('add-profile')
  async addProfile(
    @Body() vendorProfileDto: VendorProfileDto,
    @Req() req: any,
  ) {
    try {
      let data = await this.vendorService.addProfile(vendorProfileDto);
      if (data == 'ALREADY_EXIST') {
        return {
          statusCode: 400,
          data: null,
          status: 'success',
          message: 'Email/Phone already exist',
        };
      }
      return {
        statusCode: 200,
        data: data,
        message: 'Vendor created successfully',
        status: 'success',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }
  @Get('/all')
  async findAll() {
    let data = await this.vendorService.findAll();
    return {
      statusCode: 200,
      status: 'success',
      data: data,
      message: 'Vendors list fetched successfully',
    };
  }

  @Post('/get')
  async findOne(@Body() body: { vendor_id: any }) {
    try {
      let data = await this.vendorService.findOne(body.vendor_id);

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
        status: 'success',
        data: data,
        message: 'Record fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('update-status')
  async updateStatus(@Body() body: { vendor_id: any; status: boolean }) {
    try {
      if (
        !body.vendor_id &&
        (body.status == undefined || body.status == null)
      ) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'vendor id and status is required',
        };
      }
      let data = await this.vendorService.updateStatus(body);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Status updated successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('update')
  async update(@Body() body: any) {
    try {
      if (!body.vendor_id) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'vendor id is required',
        };
      }
      let data = await this.vendorService.update(body);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Status updated successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('delete')
  async remove(@Body() body: { vendor_id: any }) {
    try {
      let data = await this.vendorService.remove(body.vendor_id);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Vendor deleted successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  // @Post('update-kyc-detail')
  // @UseInterceptors(
  //   FileInterceptor('image', {
  //     storage: diskStorage({
  //       destination: (request: any, file, callback) => {
  //         const { key, ...data } = request.body;
  //         var uploadPath = '';
  //         switch (key) {
  //           case 'fssai_detail':
  //             uploadPath = `./public/uploads/vendor/${request.user.id}/documents/fssai/`;
  //             break;
  //           //  case 'bank_detail':
  //           //   uploadPath = `./public/uploads/vendor/${request.user.id}/documents/bank/`
  //           //  break;
  //           case 'gstn_detail':
  //             uploadPath = `./public/uploads/vendor/${request.user.id}/documents/gstn/`;
  //             break;
  //           case 'pan_detail':
  //             uploadPath = `./public/uploads/vendor/${request.user.id}/documents/pan/`;
  //             break;
  //           default:
  //             uploadPath = `./public/uploads/vendor/documents/${request.user.id}/`;
  //         }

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
  // async updateKycDetail(
  //   @UploadedFile() file: Express.Multer.File,
  //   @Body() body: any,
  //   @Req() req: any,
  // ) {
  //   const { restaurant_id, key, ...data } = body;
  //   if (!restaurant_id) {
  //     return {
  //       statusCode: 400,
  //       data: null,
  //       message: 'Restaurant id is required',
  //       status: 'success',
  //     };
  //   }

  //   if (!key) {
  //     return {
  //       statusCode: 400,
  //       data: null,
  //       message: 'Kyc document type is required',
  //       status: 'success',
  //     };
  //   }

  //   try {
  //     const { key, ...data } = body;
  //     if (!key) {
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message: 'Kyc document type is required',
  //         status: 'success',
  //       };
  //     }
  //     if (key == 'gstn_detail' && !file) {
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message: 'Gstn document not found',
  //         status: 'success',
  //       };
  //     }
  //     if (key == 'pan_detail' && !file) {
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message: 'Pan document not found',
  //         status: 'success',
  //       };
  //     }
  //     if (key == 'fssai_detail' && !file) {
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message: 'Fssai document not found',
  //         status: 'success',
  //       };
  //     }
  //     let dto: any = this.getDto(key);
  //     if (!dto) {
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message: 'Please send correct key',
  //         status: 'success',
  //       };
  //     }
  //     let oWithKey: any = '';
  //     oWithKey = { [key]: data[key] };
  //     oWithKey[key] = JSON.parse(oWithKey[key]);
  //     if (file) {
  //       oWithKey[key].image = file.path;
  //     }
  //     // console.log(oWithKey);

  //     const dtoInstance = plainToInstance(dto, oWithKey);
  //     const errors = await validate(dtoInstance);
  //     if (errors && errors.length > 0) {
  //       const firstConstraintKey =
  //         errors[0] && errors[0].children[0].constraints
  //           ? errors[0].children[0].constraints
  //           : '';
  //       let key = Object.keys(firstConstraintKey)[0];
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message: firstConstraintKey[key] ? firstConstraintKey[key] : 'Error',
  //         status: 'success',
  //       };
  //     }
  //     let data2 = await this.kycService.updateKycDocumentDetail(
  //       dtoInstance,
  //       req.user.id,
  //       key,
  //       restaurant_id,
  //     );
  //     return {
  //       statusCode: 200,
  //       data: data2 ? data2[0] : null,
  //       status: 'success',
  //       message: 'KYC detail updated',
  //     };
  //   } catch (err) {
  //     // console.log(err);
  //     return {
  //       statusCode: 500,
  //       data: err,
  //       status: 'faliure',
  //       message: '',
  //     };
  //   }
  // }
  @Post('update-kyc-detail')
  @UseInterceptors(
    FileInterceptor('image', {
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
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    }),
  )
  async updateKycDetail(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: any,
    @Req() req: any,
  ) {
    const { restaurant_id, key, ...data } = body;

    if (!restaurant_id) {
      return {
        statusCode: 400,
        data: null,
        message: 'Restaurant id is required',
        status: 'success',
      };
    }

    if (!key) {
      return {
        statusCode: 400,
        data: null,
        message: 'Kyc document type is required',
        status: 'success',
      };
    }

    try {
      let dto: any = this.getDto(key);
      if (!dto) {
        return {
          statusCode: 400,
          data: null,
          message: 'Please send correct key',
          status: 'success',
        };
      }

      let oWithKey: any = { [key]: JSON.parse(data[key]) };

      // If file exists, upload to S3 and save the full URL
      if (file) {
        const uploaded = await this.s3Service.uploadFile(file);
        oWithKey[key].image = uploaded.url; // full S3 URL
      }

      const dtoInstance = plainToInstance(dto, oWithKey);
      const errors = await validate(dtoInstance);

      if (errors && errors.length > 0) {
        const firstConstraintKey =
          errors[0] && errors[0].children[0].constraints
            ? errors[0].children[0].constraints
            : '';
        const firstKey = Object.keys(firstConstraintKey)[0];
        return {
          statusCode: 400,
          data: null,
          message: firstConstraintKey[firstKey] || 'Error',
          status: 'success',
        };
      }

      const data2 = await this.kycService.updateKycDocumentDetail(
        dtoInstance,
        req.user.id,
        key,
        restaurant_id,
      );

      return {
        statusCode: 200,
        data: data2 ? data2[0] : null,
        status: 'success',
        message: 'KYC detail updated',
      };
    } catch (err) {
      console.error(err);
      return {
        statusCode: 500,
        data: err,
        status: 'failure',
        message: 'Internal server error',
      };
    }
  }

  @Post('add-team-member')
  async addTeamMember(@Req() req: any, @Body() createTeamDto: CreateTeamDto) {
    try {
      let user_id = null;
      let teamId = null;
      let getTeamVendorData = null;

      // Determine the actual vendor ID
      if (req.user.user_type === 'vendor') {
        user_id = req.user.id;
        console.log(`👤 Vendor user: using own id => ${user_id}`);
      } else {
        teamId = req.user.id;
        getTeamVendorData = await this.teamService.findTeamMemberById(teamId);
        user_id = getTeamVendorData?.vendor_id;
        console.log(`👥 Team member: vendor_id => ${user_id}`);
      }
      const result = await this.teamService.addTeamMember(
        createTeamDto,
        user_id,
      );

      if (result === 'EMAIL_EXISTS') {
        return {
          statusCode: 400,
          status: 'error',
          data: null,
          message: 'Email already exists with team',
        };
      }

      if (result === 'PHONE_EXISTS') {
        return {
          statusCode: 400,
          status: 'error',
          data: null,
          message: 'Phone already exists with team',
        };
      }

      return {
        statusCode: 200,
        data: result,
        status: 'success',
        message: 'Record created successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }

  @Post('update-team-member')
  async updateTeamMember(
    @Body() updateTeamDto: UpdateTeamDto,
    @Req() req: any,
  ) {
    try {
      let user_id = null;
      let teamId = null;
      let getTeamVendorData = null;

      // Determine the actual vendor ID
      if (req.user.user_type === 'vendor') {
        user_id = req.user.id;
        console.log(`👤 Vendor user: using own id => ${user_id}`);
      } else {
        teamId = req.user.id;
        getTeamVendorData = await this.teamService.findTeamMemberById(teamId);
        user_id = getTeamVendorData?.vendor_id;
        console.log(`👥 Team member: vendor_id => ${user_id}`);
      }
      const data = await this.teamService.updateTeamMember(
        updateTeamDto,
        user_id,
      );
      if (data === 'EMAIL_EXISTS') {
        return {
          statusCode: 400,
          status: 'error',
          data: null,
          message: 'Email already exists with team or vendor',
        };
      }

      if (data === 'PHONE_EXISTS') {
        return {
          statusCode: 400,
          status: 'error',
          data: null,
          message: 'Phone already exists with team or vendor',
        };
      }

      if (data === 'NOT_FOUND') {
        return {
          statusCode: 404,
          status: 'error',
          data: null,
          message: 'Team member not found ',
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Team member updated successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }
  @Post('/get-team-member')
  async getTeamMember(
    @Body() body: { team_member_id: any; restaurant_id: any },
    @Req() req: any,
  ) {
    try {
      let user_id = null;
      let teamId = null;
      let getTeamVendorData = null;

      // Determine the actual vendor ID
      if (req.user.user_type === 'vendor') {
        user_id = req.user.id;
        console.log(`👤 Vendor user: using own id => ${user_id}`);
      } else {
        teamId = req.user.id;
        getTeamVendorData = await this.teamService.findTeamMemberById(teamId);
        user_id = getTeamVendorData?.vendor_id;
        console.log(`👥 Team member: vendor_id => ${user_id}`);
      }

      const data = await this.teamService.getTeamMember(body, user_id);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Record fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Post('delete-team-member')
  async deleteTeamMember(
    @Req() req: any,
    @Body() body: { team_member_id: any; restaurant_id: any },
  ) {
    try {
      let user_id = null;
      let teamId = null;
      let getTeamVendorData = null;

      // Determine the actual vendor ID
      if (req.user.user_type === 'vendor') {
        user_id = req.user.id;
        console.log(`👤 Vendor user: using own id => ${user_id}`);
      } else {
        teamId = req.user.id;
        getTeamVendorData = await this.teamService.findTeamMemberById(teamId);
        user_id = getTeamVendorData?.vendor_id;
        console.log(`👥 Team member: vendor_id => ${user_id}`);
      }

      const data = await this.teamService.deleteTeamMember(body, user_id);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Record deleted successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }
  @Post('all-team-member')
  async allTeamMember(@Req() req: any, @Body() body: { restaurant_id: any }) {
    try {
      let user_id = null;
      let teamId = null;
      let getTeamVendorData = null;

      // Determine the actual vendor ID
      if (req.user.user_type === 'vendor') {
        user_id = req.user.id;
        console.log(`👤 Vendor user: using own id => ${user_id}`);
      } else {
        teamId = req.user.id;
        getTeamVendorData = await this.teamService.findTeamMemberById(teamId);
        user_id = getTeamVendorData?.vendor_id;
        console.log(`👥 Team member: vendor_id => ${user_id}`);
      }

      const data = await this.teamService.allTeamMember(
        body.restaurant_id,
        user_id,
        teamId,
      );
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Record  successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }
  @Post('role-with-permission-list')
  async rolesWithPermissionList(@Body() body: { restaurant_id: any }) {
    try {
      console.log(body.restaurant_id);
      const data = await this.teamService.rolesWithPermissionList(
        body.restaurant_id,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Role with Permission ist fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  @Post('active-inactive-team-member')
  async activeInactiveTeamMember(
    @Body() body: { is_active: boolean; team_member_id: any },
    @Req() req: any,
  ) {
    let vendor_id = null;
    let teamId = null;
    let getTeamVendorData = null;

    // Determine the actual vendor ID
    if (req.user.user_type === 'vendor') {
      vendor_id = req.user.id;
      console.log(`👤 Vendor user: using own id => ${vendor_id}`);
    } else {
      teamId = req.user.id;
      getTeamVendorData = await this.teamService.findTeamMemberById(teamId);
      vendor_id = getTeamVendorData?.vendor_id;
      console.log(`👥 Team member: vendor_id => ${vendor_id}`);
    }
    try {
      let data = await this.teamService.activeInactiveTeamMember(
        body.team_member_id,
        body.is_active,
        vendor_id,
      );
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Update team member status',
      };
    } catch (err) {
      console.log('Error in activeInactiveTeamMember:', err);
      return _500_error;
    }
  }
  @Public()
  @Post('send-otp')
  async sendOpt(@Body() body: { email: string; phone: number }) {
    try {
      if (!body.email && !body.phone) {
        return {
          statusCode: 400,
          status: 'success',
          message: 'Email/phone is required',
          data: null,
        };
      }
      let data = await this.vendorService.sendOtp(body.phone, body.email);
      return {
        statusCode: 200,
        data: data,
        message: 'Otp sent succesfully',
        status: 'success',
      };
    } catch (err) {
      return _500_error;
    }
  }

  // @Post('/manage-profile')
  // @UseInterceptors(
  //   FileInterceptor('profile_pic', {
  //     storage: diskStorage({
  //       destination: './uploads/profile_pics', // 🔁 your upload folder
  //       filename: (req, file, cb) => {
  //         const uniqueSuffix =
  //           Date.now() + '-' + Math.round(Math.random() * 1e9);
  //         const ext = extname(file.originalname);
  //         cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  //       },
  //     }),
  //   }),
  // )
  // async manageProfile(
  //   @UploadedFile() file: Express.Multer.File,
  //   @Body() body: any,
  //   @Req() req: any,
  // ) {
  //   const filePath = file ? `/uploads/profile_pics/${file.filename}` : null;
  //   const data = await this.vendorService.manageProfile(
  //     { ...body, profile_pic: filePath },
  //     req.user.id,
  //   );

  //   if (data === 'ALREADY_EXIST') {
  //     return {
  //       statusCode: 400,
  //       status: 'success',
  //       data: null,
  //       message: 'Email/phone already exists',
  //     };
  //   }

  //   return {
  //     statusCode: 200,
  //     status: 'success',
  //     data,
  //     message: 'Profile updated successfully',
  //   };
  // }
  @Post('/manage-profile')
  @UseInterceptors(
    FileInterceptor('profile_pic', {
      storage: memoryStorage(), // store temporarily in memory
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|svg\+xml)$/)) {
          return cb(
            new BadRequestException('Only image files are allowed!'),
            false,
          );
        }
        cb(null, true);
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    }),
  )
  async manageProfile(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: any,
    @Req() req: any,
  ) {
    try {
      let profilePicUrl = null;

      // If file exists, upload to S3 and get full URL
      if (file) {
        const uploaded = await this.s3Service.uploadFile(file);
        profilePicUrl = uploaded.url; // full S3 URL
      }

      const data = await this.vendorService.manageProfile(
        { ...body, profile_pic: profilePicUrl },
        req.user.id,
      );

      if (data === 'ALREADY_EXIST') {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Email/phone already exists',
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        data,
        message: 'Profile updated successfully',
      };
    } catch (err) {
      console.error(err);
      return {
        statusCode: 500,
        status: 'failure',
        data: err,
        message: 'Internal server error',
      };
    }
  }

  @Post('save-vendor-fcm-token')
  async saveVendorFCMToken(
    @Body() updateVendorDto: UpdateVendorDto,
    @Req() request: any,
  ) {
    try {
      const { vendor_id, device_id, fcm_token } = updateVendorDto;

      if (!vendor_id || !device_id || !fcm_token) {
        return {
          statusCode: 400,
          data: null,
          status: 'failure',
          message: 'vendor_id, device_id, and fcm_token are required',
        };
      }

      let userteam = null;

      if (request.user.user_type !== 'vendor') {
        userteam = request.user.id; // Assuming this is the team member's ID
        console.log(`👥 Team member: user ID from JWT => ${userteam}`);
      }

      const response = await this.vendorService.saveVendorFCMToken(
        updateVendorDto,
        userteam,
      );

      if (!response.success) {
        return {
          statusCode: 404,
          data: null,
          status: 'failure',
          message: response.message,
        };
      }

      return {
        statusCode: 200,
        data: response.data,
        status: 'success',
        message: response.message,
      };
    } catch (error) {
      console.error('Error saving FCM token:', error);
      // return {
      //   statusCode: 500,
      //   data: null,
      //   status: 'failure',
      //   message: 'Internal server error',
      // };
    }
  }

  @Get('logout')
  async logout(@Req() request: any) {
    try {
      let vendorId = null;
      let teamMemberId = null;

      if (request.user.user_type === 'vendor') {
        vendorId = request.user.id;
      } else {
        teamMemberId = request.user.id;
      }

      await this.vendorService.logout(vendorId, teamMemberId);

      return {
        statusCode: 200,
        status: 'success',
        message: 'Logged out successfully',
      };
    } catch (error) {
      console.error('❌ Logout error:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Logout failed',
      };
    }
  }

  @Delete('delete-vendor-record')
  async deleteVendor(@Req() request: any) {
    try {
      let vendorId = null;

      // ✅ START: Only allow vendor users to delete their own records
      if (request.user.user_type === 'vendor') {
        vendorId = request.user.id;
        console.log(`👤 Vendor user: using own id => ${vendorId}`);
      }
      // ✅ END

      await this.vendorService.deleteVendor(vendorId); // Await added
      return {
        statusCode: 200,
        status: 'success',
        message: 'Vendor deleted successfully',
      };
    } catch (error) {
      console.error('❌ Delete vendor error:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Delete vendor failed',
      };
    }
  }

  @Post('change-vendor-status')
  async changeVendorStatus(@Req() request: any, @Body() body: any) {
    return this.vendorService.changeVendorStatus(body);
  }
}
