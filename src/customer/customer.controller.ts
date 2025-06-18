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
  UseGuards,
  UseInterceptors,
  BadRequestException,
  UploadedFile,
} from '@nestjs/common';
import { CustomerService } from './customer.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CustomerProfileDto } from './dto/customer-profile.dto';
import { Public } from 'src/common/decorators/public.decorator';
import { _500_error } from 'src/common/utilities/500';
import { Roles } from '../common/decorators/roles/roles.decorator';
import { Role } from '../common/Enums/role.enum';
import { RolesGuard } from '../common/guards/roles/roles.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { existsSync, mkdirSync } from 'fs';
import { extname } from 'path';
import { CustomerAddressDto } from './dto/customer-address-dto';
import { AuthGuard } from '@nestjs/passport';
@Controller('customers')
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}
  @Public() // This route is accessible without authentication
  @Post()
  async create(
    @Body() createCustomerDto: CreateCustomerDto,
    @Req() request: Request,
  ) {
    try {
      if (!createCustomerDto.email && !createCustomerDto.phone) {
        return {
          statusCode: 400,
          data: null,
          status: 'failure',
          message: 'Email/phone is required',
        };
      }
      const data = await this.customerService.create(
        createCustomerDto,
        request,
      );
      console.log(data, ' this is the data');
      if (data === 'PASSWORD_REQUIRED') {
        return {
          statusCode: 400,
          data: null,
          status: 'failure',
          message: 'Set your password first',
        };
      }
      if (data === 'NO_PASSWORD') {
        return {
          statusCode: 422, // Unprocessable Entity
          data: null,
          status: 'failure',
          message: 'Password is required',
        };
      }

      if (data === 'INVALID_PASSWORD') {
        return {
          statusCode: 409, // Conflict
          data: null,
          status: 'failure',
          message: 'Password is incorrect',
        };
      }

      if (data === 'ACCOUNT_DEACTIVATED') {
        return {
          statusCode: 403,
          data: null,
          status: 'failure',
          message: 'Your account is deactivated',
        };
      }

      return {
        statusCode: 200,
        data,
        status: 'success',
        message: 'Otp has been sent successfully',
      };
    } catch (error) {
      console.log(error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Internal Server Error',
        data: null,
      };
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

  @Get('/detail')
  @Roles(Role.CUSTOMER)
  @UseGuards(RolesGuard)
  async customerInfo(@Req() req: any) {
    try {
      return {
        statusCode: 200,
        data: await this.customerService.getLoggedInCustomerInfo(req.user.id),
        status: 'success',
        message: 'Record fetched successfully',
      };
    } catch (error) {
      return _500_error;
    }
  }
  @Get('info/:id')
  async findOne(@Param('id') id: string) {
    try {
      return {
        statusCode: 200,
        data: await this.customerService.findOne(id),
        status: 'success',
        message: 'User fetched successfully',
      };
    } catch (error) {
      return _500_error;
    }
  }

  @Post('update')
  async update(
    @Body() updateCustomerDto: UpdateCustomerDto,
    @Req() request: any,
  ) {
    try {
      return {
        statusCode: 200,
        data: await this.customerService.update(
          updateCustomerDto,
          request.user.id,
        ),
        status: 'success',
        message: 'Customer updated successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  //old code
  // @Delete('info/:id')
  // async remove(@Param('id') id: string) {
  //   try {
  //   } catch (error) {}
  //   return {
  //     statusCode: HttpStatus.OK,
  //     data: await this.customerService.remove(id),
  //   };
  // }

  //New code
  @Delete('info/:id')
  async remove(@Param('id') id: string) {
    try {
      const deletedCustomer = await this.customerService.remove(id);

      if (!deletedCustomer) {
        return {
          statusCode: 404,
          status: 'failure',
          data: null,
          message: 'Customer not found',
        };
      }

      return {
        statusCode: 200,
        status: 'success',
        data: deletedCustomer,
        message: 'Customer deleted successfully',
      };
    } catch (error) {
      return {
        statusCode: 500,
        status: 'failure',
        data: null,
        message: 'An error occurred while deleting the customer',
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
      let output = await this.customerService.sendOtp(phone, email);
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
  // @Public()
  // @Post('/verify-otp')
  // async verifyOtp(
  //   @Body('phone') phone: number = null,
  //   @Body('email') email: string = null,
  //   @Body('otp') otp: number,
  //   @Req() request: Request,
  // ) {
  //   try {
  //     let data = await this.customerService.verifyOtp(
  //       request,
  //       phone,
  //       email,
  //       otp,
  //     );
  //     let obj = {
  //       statusCode: 400,
  //       data: null,
  //       status: 'success',
  //       message: '',
  //     };
  //     if (data == 'NOT_EXIST') {
  //       obj.message = 'Customer does not exists';
  //       return obj;
  //     }
  //     if (data == 'ACCOUNT_DEACTIVATED') {
  //       obj.message = 'Account is deactivated';
  //       return obj;
  //     }
  //     if (data == 'INVALID_OTP') {
  //       obj.message = 'Otp is invalid';
  //       return obj;
  //     }
  //     if (data == 'OTP_EXPIRED') {
  //       obj.message = 'Otp has expired';
  //       return obj;
  //     }
  //     if (data == 'LIMIT_REACHED') {
  //       obj.message = 'Maximum otp attempts reached. Please resend OTP';
  //       return obj;
  //     }
  //     if (data == 'OTP_VERIFIED') {
  //       obj.statusCode = 200;
  //       obj.message = 'Otp verified.';
  //       return obj;
  //     }
  //     if (data == 'faliure') {
  //       obj.message = 'Something went wrong';
  //     } else {
  //       obj.data = data;
  //       obj.statusCode = 200;
  //       obj.message = 'Logged in successfully';
  //       return obj;
  //     }
  //     return obj;
  //   } catch (error) {
  //     return {
  //       statusCode: 500,
  //       data: null,
  //       status: 'faliure',
  //       message: 'Something went wrong',
  //     };
  //   }
  // }

  @Public()
  @Post('/verify-otp')
  async verifyOtp(
    @Body('phone') phone: number = null,
    @Body('email') email: string = null,
    @Body('otp') otp: number,
    @Body('device_id') deviceId: string = null,
    @Req() request: Request,
  ) {
    const createResponse = (
      statusCode: number,
      message: string,
      data: any = null,
    ) => ({
      statusCode,
      message,
      status: statusCode === 200 ? 'success' : 'failure',
      data,
    });

    try {
      const result = await this.customerService.verifyOtp(
        request,
        phone,
        email,
        otp,
        deviceId,
      );

      switch (result) {
        case 'NOT_EXIST':
          return createResponse(404, 'Customer does not exist');
        case 'ACCOUNT_DEACTIVATED':
          return createResponse(403, 'Account is deactivated');
        case 'OTP_NOT_FOUND':
          return createResponse(404, 'OTP not found for the given contact');
        case 'INVALID_OTP':
          return createResponse(400, 'OTP is invalid');
        case 'OTP_EXPIRED':
          return createResponse(410, 'OTP has expired');
        case 'LIMIT_REACHED':
          return createResponse(
            429,
            'Maximum OTP attempts reached. Please resend OTP',
          );
        case 'OTP_VERIFIED':
          return createResponse(200, 'OTP verified.');
        case 'failure':
          return createResponse(500, 'Something went wrong');
        default:
          return createResponse(200, 'Logged in successfully', result);
      }
    } catch (error) {
      console.error('OTP verification error:', error);
      return createResponse(500, 'Something went wrong');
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
      let data = await this.customerService.forgetPassword(body);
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
  @Post('/change-password')
  async changePassword(
    @Body('oldPassword') oldPassword: string,
    @Body('newPassword') newPassword: string,
    @Body('email') email: string = null,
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
      if (oldPassword != newPassword) {
        return {
          statusCode: 200,
          status: 'faliure',
          data: null,
          message: 'Old password and new password does not matched',
        };
      }
      let output = await this.customerService.changePassword(
        oldPassword,
        newPassword,
        email,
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
  @Public()
  @Post('/update-password')
  // async updatePassword(
  //   @Body('newPassword') newPassword: string,
  //   @Body('confirmPassword') confirmPassword: string,
  //   @Body('email') email: string = null,
  // ) {
  //   try {
  //     if (!confirmPassword || !newPassword) {
  //       return {
  //         statusCode: 400,
  //         status: 'faliure',
  //         data: null,
  //         message: 'Password and confirm password required',
  //       };
  //     }
  //     if (!email) {
  //       return {
  //         statusCode: 400,
  //         status: 'faliure',
  //         data: null,
  //         message: 'Email is required',
  //       };
  //     }
  //     if (confirmPassword != newPassword) {
  //       return {
  //         statusCode: 400,
  //         status: 'faliure',
  //         data: null,
  //         message: 'Password and confirm password should be same',
  //       };
  //     }

  //     let output = await this.customerService.updatePassword(
  //       newPassword,
  //       confirmPassword,
  //       email,
  //     );
  //     console.log(output, ' this is the output');

  //     if (typeof output === 'string') {
  //       if (output === 'NOT_EXIST') {
  //         return {
  //           statusCode: 400,
  //           data: null,
  //           status: 'failure',
  //           message: 'Customer does not exist with given email',
  //         };
  //       }

  //       if (output === 'OLD_PASSWORD') {
  //         return {
  //           statusCode: 400,
  //           data: null,
  //           status: 'failure',
  //           message: 'You cannot set old password',
  //         };
  //       }
  //     } else {
  //       if (output.status === 'PASSWORD_SET') {
  //         return {
  //           statusCode: 200,
  //           data: output.data,
  //           status: 'success',
  //           message: 'Password set successfully',
  //         };
  //       }

  //       if (output.status === 'PASSWORD_UPDATED') {
  //         return {
  //           statusCode: 200,
  //           data: output.data,
  //           status: 'success',
  //           message: 'Password updated successfully',
  //         };
  //       }
  //     }
  //   } catch (error) {
  //     return {
  //       statusCode: 500,
  //       data: error,
  //       status: 'faliure',
  //       message: 'Something went wrong',
  //     };
  //   }
  // }
  async updatePassword(
    @Body('newPassword') newPassword: string,
    @Body('confirmPassword') confirmPassword: string,
    @Body('email') email: string = null,
    @Body('old_password') old_password: string = null, // <-- add this line
  ) {
    try {
      if (!confirmPassword || !newPassword) {
        return {
          statusCode: 400,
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

      const output = await this.customerService.updatePassword(
        newPassword,
        confirmPassword,
        email,
        old_password, // <-- pass old password
      );

      if (typeof output === 'string') {
        if (output === 'NOT_EXIST') {
          return {
            statusCode: 400,
            data: null,
            status: 'failure',
            message: 'Customer does not exist with given email',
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
        if (output === 'Mismatch_old_password') {
          return {
            statusCode: 400,
            data: null,
            status: 'failure',
            message: 'Old password does not match',
          };
        }
      } else {
        if (output.status === 'PASSWORD_SET') {
          return {
            statusCode: 200,
            data: output.data,
            status: 'success',
            message: 'Password set successfully',
          };
        }

        if (output.status === 'PASSWORD_UPDATED') {
          return {
            statusCode: 200,
            data: output.data,
            status: 'success',
            message: 'Password updated successfully',
          };
        }
      }
    } catch (error) {
      return {
        statusCode: 500,
        data: error,
        status: 'failure',
        message: 'Something went wrong',
      };
    }
  }

  @Post('address')
  @Roles(Role.CUSTOMER)
  @UseGuards(RolesGuard)
  async addAddress(
    @Body() customerAddressDto: CustomerAddressDto,
    @Req() request: any,
  ) {
    try {
      let data = await this.customerService.addAddress(
        customerAddressDto,
        request.user.id,
      );
      return data;
    } catch (error) {
      console.error('Error in addAddress:', error);
      return _500_error;
    }
  }
  @Post('getDistence')
  async getDistence(
    @Body() body: { lat1: number; long1: number; lat2: number; long2: number },
  ) {
    if (!body.lat1 || !body.long1 || !body.lat2 || !body.long2) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        status: 'faliure',
        message: 'Customer/Rider lat/long missing',
        data: [],
      };
    }
    let data = await this.customerService.getDistenceFromRider(body);
    return {
      statusCode: HttpStatus.OK,
      data: data,
    };
  }
  @Roles(Role.CUSTOMER)
  @UseGuards(RolesGuard)
  @Post('update-profile')
  @UseInterceptors(
    FileInterceptor('profile_pic', {
      storage: diskStorage({
        destination: (req: any, file, callback) => {
          const uploadPath =
            './public/uploads/customer/' + req.user.id + '/profile';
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
  async updateProfile(
    @UploadedFile() file: Express.Multer.File,
    @Body() customerProfileDto: CustomerProfileDto,
    @Req() request: any,
  ) {
    try {
      customerProfileDto.profile_pic = file ? file.path : null;
      let data = await this.customerService.updateProfile(
        customerProfileDto,
        request.user.id,
      );
      let obj = {
        statusCode: 400,
        message: '',
        status: 'success',
        data: null,
      };
      if (data == 'EMAIL_EXIST') {
        obj.message = 'Email already exist';
        return obj;
      }
      if (data == 'PHONE_EXIST') {
        obj.message = 'Phone already exist';
        return obj;
      }
      obj.message = 'Profile updated succesfully';
      obj.data = data;
      obj.statusCode = 200;
      return obj;
    } catch (error) {
      console.log(error);
      return _500_error;
    }
  }

  @Roles(Role.CUSTOMER)
  @UseGuards(RolesGuard)
  @Post('update-profile-image')
  @UseInterceptors(
    FileInterceptor('profile_pic', {
      storage: diskStorage({
        destination: (req: any, file, callback) => {
          const uploadPath = './uploads/customers/' + req.user.id + 'profile/';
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
  async updateProfileImage(@UploadedFile() file: Express.Multer.File) {
    try {
      if (!file) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'File not found',
        };
      }
      return {
        statusCode: 200,
        data: { file: file.filename },
        message: 'File uploaded successfully!',
        status: 'success',
      };
    } catch (error) {
      return _500_error;
    }
  }

  /// Update Customer personal info
  @Roles(Role.CUSTOMER)
  @Post('/update-customer-info')
  async updateCustomerInfo(
    @Body() body: any, // Capture the entire body
    @Req() req: any,
  ) {
    try {
      // console.log('Request body:', body); // Log the entire request body

      // Check if all required fields are present
      if (
        !body ||
        !body.name ||
        //  !body.email ||
        !body.phone
        // !body.date_of_birth ||
        //  !body.gender
      ) {
        //     console.log('Missing required fields');
        return {
          statusCode: 400,
          status: 'failure',
          data: null,
          message: 'All fields are required',
        };
      }
      //  console.log('User ID:', req.user);
      const userId = req.user?.id || req.user?.sub || null;
      //  console.log('User ID:', userId);
      if (!userId) {
        //  console.log('User ID not found');
        return {
          statusCode: 401,
          status: 'failure',
          data: null,
          message: 'Unauthorized',
        };
      }
      //    console.log('User ID:', userId);

      // Check if the email already exists
      if (body.email) {
        const emailExists = await this.customerService.isEmailTaken(
          body.email,
          userId,
        );
        //  console.log('Email exists check:', emailExists);
        if (emailExists) {
          //    console.log('Email already exists:', body.email);
          return {
            statusCode: 400,
            status: 'failure',
            data: null,
            message: 'Email already exists',
          };
        }
      }

      // Check if the phone number already exists
      const phoneExists = await this.customerService.isPhoneTaken(
        body.phone,
        userId,
      );
      //   console.log('Phone exists check:', phoneExists);

      if (phoneExists) {
        //      console.log('Phone number already exists:', body.phone);
        return {
          statusCode: 400,
          status: 'failure',
          data: null,
          message: 'Phone already exists',
        };
      }

      // Log before updating customer info
      //  console.log('Updating customer info for user:', userId);

      const result = await this.customerService.updateCustomerInfo(userId, {
        name: body.name,
        email: body.email,
        date_of_birth: body.date_of_birth,
        phone: body.phone,
        gender: body.gender,
      });

      // Log the result of the update
      //  console.log('Customer info updated successfully:', result);

      return result;
    } catch (error) {
      //  console.error('Error in updateCustomerInfo controller:', error);
      return {
        statusCode: 500,
        status: 'failure',
        data: null,
        message: 'Something went wrong during the update',
      };
    }
  }

  // new add my shivendra
  // Endpoint to check device info for the customer
  @Post('check-device-info')
  @Roles(Role.CUSTOMER)
  @UseGuards(RolesGuard)
  async checkDeviceInfo(
    @Body('device_id') deviceId: string,
    @Req() request: any,
  ) {
    try {
      // Check if device_id is provided
      if (!deviceId) {
        return {
          statusCode: 400,
          status: 'failure',
          data: null,
          message: 'Device ID is required',
        };
      }

      // Call the service to check device info
      const result = await this.customerService.checkDeviceInfo(
        request.user.id, // Customer ID from request (authenticated user)
        deviceId,
      );

      if (result.statusCode === 400) {
        // If device ID not matched, return 401 status code
        return {
          statusCode: 401,
          status: 'failure',
          data: null,
          message:
            result.message ||
            'Unauthorized: Device ID not matched or customer is deleted',
        };
      }

      return {
        statusCode: 200,
        data: result.data,
        status: 'success',
        message: result.message,
      };
    } catch (error) {
      console.error('Error in checkDeviceInfo:', error);
      return {
        statusCode: 500,
        status: 'failure',
        message: 'Internal server error',
      };
    }
  }

  @Post('/logout')
  @UseGuards(AuthGuard('jwt'))
  async logout(@Req() request: any) {
    return this.customerService.logout(request.user);
  }
}
