import {
  Injectable,
  Inject,
  forwardRef,
  NotFoundException,
  BadRequestException,
  HttpStatus,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { Customer } from './schemas/customer.schema';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { EmailService } from 'src/common/utilities/send_emails';
// import {
//   decryptPassword,
//   encryptPassword,
// } from 'src/common/utilities/encrypting_&_decrypting_password';
import {
  encryptPassword,
  decryptPassword,
} from 'src/common/utilities/encrypting_&_decrypting_password';

import { generateNumericOtp } from 'src/common/utilities/generateOtp';
import { getDistance } from '../common/utilities/locationService';
import { AuthService } from '../auth/auth.service';
import { Wallet, WalletDocument } from 'src/wallet/entities/wallet.schema';
import { WalletService } from 'src/wallet/wallet.service';
import { TempOtp } from './schemas/temp-otp.schema';
@Injectable()
export class CustomerService {
  constructor(
    @InjectModel('TempOtp') private tempOtpModel: Model<TempOtp>,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<Customer>,
    @InjectModel(Wallet.name)
    private readonly walletModel: Model<WalletDocument>,
    private readonly emailService: EmailService,
    private readonly authService: AuthService,
    private readonly walletService: WalletService,
  ) { }
  // creating a customer
  // async create(createCustomerDto: CreateCustomerDto, request: any) {
  //   let existingCustomer: Customer | null;

  //   // ✅ Case 1: Login/Signup using phone only (NO password check)
  //   if (createCustomerDto.phone) {
  //     existingCustomer = await this.customerModel
  //       .findOne({ phone: createCustomerDto.phone })
  //       .exec();

  //     if (existingCustomer && existingCustomer.isDeleted === true) {
  //       return 'ACCOUNT_DEACTIVATED';
  //     }

  //     if (!existingCustomer) {
  //       const newCustomer = new this.customerModel({
  //         ...createCustomerDto,
  //         isDeleted: false,
  //         createdAt: new Date(),
  //         noOfTries: 0,
  //       });

  //       await newCustomer.save();
  //       const { phone, email } = newCustomer;
  //       const otp = await this.sendOtp(phone, email);
  //       return otp;
  //     } else {
  //       const { phone, email } = createCustomerDto;
  //       const otp = await this.sendOtp(phone, email);
  //       return otp;
  //     }
  //   }

  //   // ✅ Case 2: Login/Signup using email (password check required)
  //   else if (createCustomerDto.email) {
  //     if (!createCustomerDto.password) {
  //       return 'NO_PASSWORD';
  //     }

  //     existingCustomer = await this.customerModel
  //       .findOne({ email: createCustomerDto.email })
  //       .exec();

  //     if (existingCustomer && existingCustomer.isDeleted === true) {
  //       return 'ACCOUNT_DEACTIVATED';
  //     }

  //     if (!existingCustomer) {
  //       const newCustomer = new this.customerModel({
  //         ...createCustomerDto,
  //         isDeleted: false,
  //         createdAt: new Date(),
  //         noOfTries: 0,
  //       });

  //       newCustomer.password = await encryptPassword(
  //         createCustomerDto.password,
  //       );
  //       await newCustomer.save();

  //       const { phone, email } = newCustomer;
  //       const otp = await this.sendOtp(phone, email);
  //       return otp;
  //     } else {
  //       if (!existingCustomer.password) {
  //         return 'PASSWORD_REQUIRED'; // ⚠️ No password set yet
  //       }
  //       if (existingCustomer.password) {
  //         const decryptedPassword = await decryptPassword(
  //           existingCustomer.password,
  //           createCustomerDto.password,
  //         );
  //         if (decryptedPassword !== createCustomerDto.password) {
  //           return 'INVALID_PASSWORD';
  //         }
  //       } else {
  //         return 'PASSWORD_REQUIRED';
  //       }

  //       const { phone, email } = createCustomerDto;
  //       const otp = await this.sendOtp(phone, email);
  //       return otp;
  //     }
  //   }

  //   // ✅ If neither phone nor email is provided
  //   return 'INVALID_REQUEST';
  // }
  async create(createCustomerDto: CreateCustomerDto, request: any) {
    let existingCustomer: Customer | null;

    const { phone, email, password } = createCustomerDto;

    // ✅ Case 1: Phone-based login/signup (no password check)
    if (phone) {
      existingCustomer = await this.customerModel.findOne({ phone }).exec();

      if (existingCustomer?.isDeleted) {
        return 'ACCOUNT_DEACTIVATED';
      }

      const otpResult = await this.sendOtp(phone, email);

      if (!otpResult) {
        throw new BadRequestException('OTP generation failed');
      }

      const { otp } = otpResult; // ✅ destructure OTP

      // Save OTP to temporary store
      await this.tempOtpModel.findOneAndUpdate(
        { phone },
        {
          phone,
          email,
          otp,
          otpExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
          type: 'customer', // OTP valid for 5 minutes
        },
        { upsert: true, new: true },
      );

      return otp; // Send OTP back to user
    }

    // ✅ Case 2: Email-based login/signup (password required)
    else if (email) {
      if (!password) {
        return 'NO_PASSWORD';
      }

      existingCustomer = await this.customerModel.findOne({ email }).exec();

      if (existingCustomer?.isDeleted) {
        return 'ACCOUNT_DEACTIVATED';
      }

      if (!existingCustomer) {
        const otpResult = await this.sendOtp(phone, email);

        if (!otpResult) {
          throw new BadRequestException('OTP generation failed');
        }

        const { otp } = otpResult; // ✅ destructure OTP

        // Save hashed password and OTP to temporary store
        const encryptedPassword = await encryptPassword(password);

        await this.tempOtpModel.findOneAndUpdate(
          { email },
          {
            phone,
            email,
            password: encryptedPassword,
            otp,
            otpExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
            type: 'customer',
            // OTP valid for 5 minutes
          },
          { upsert: true, new: true },
        );

        return otp; // Send OTP back to user
      } else {
        if (!existingCustomer.password) {
          return 'PASSWORD_REQUIRED';
        }

        const decryptedPassword = await decryptPassword(
          existingCustomer.password,
          password,
        );

        if (decryptedPassword !== password) {
          return 'INVALID_PASSWORD';
        }

        const otpResult = await this.sendOtp(phone, email);

        if (!otpResult) {
          throw new BadRequestException('OTP generation failed');
        }

        const { otp } = otpResult; // ✅ destructure OTP

        return otp; // Send OTP back to user
      }
    }

    return 'INVALID_REQUEST'; // If neither phone nor email provided
  }

  // Finding customers with limit and skip for pagination and selective field retrieval
  async findAll(limit: number = 10, page: number = 1, selectFields?: string[]) {
    const skip = (page - 1) * limit;

    const select = selectFields ? selectFields.join(' ') : undefined;

    const customers = await this.customerModel
      .find({ isDeleted: false })
      .skip(skip)
      .limit(limit)
      .select(select)
      .sort({ _id: 'asc' })
      .exec();

    const total = await this.customerModel
      .countDocuments({ isDeleted: false })
      .exec();

    return {
      customers,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  // finding specific customer by its _id
  async findOne(_id: string) {
    const customer = await this.customerModel
      .findOne({ _id, isDeleted: false })
      .exec();

    const walletBalance = await this.walletService.getWalletByUser(_id);
    console.log('Wallet Balance', walletBalance);
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${_id} not found`);
    }
    return { data: customer, status: HttpStatus.ACCEPTED };
  }

  // updating a customer
  async update(updateCustomerDto: UpdateCustomerDto, user_id) {
    return await this.customerModel.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(user_id) },
      { $set: { ...updateCustomerDto, updatedAt: new Date() } },
      { new: true },
    );
  }

  // deleting a customer
  async remove(_id: string) {
    const customer = await this.customerModel
      .findOne({
        _id,
      })
      .exec();

    // console.log("customer",customer);
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${_id} not found`);
    }

    customer.isDeleted = true;
    await customer.save();
    return { deleted: true };
  }

  // sending an OTP to a customer
  // async sendOtp(phone?: number, email?: string) {
  //   let customer: Customer | null;
  //   let otp: number;
  //   const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // OTP valid for 15 minutes

  //   if (phone) {
  //     customer = await this.findOneByPhone(phone);
  //   } else if (email) {
  //     customer = await this.findOneByEmail(email);
  //   }
  //   if (customer) {
  //     // otp = generateNumericOtp(4);
  //     otp = 1234;
  //     //  console.log(customer);
  //     //  console.log(phone);
  //     //  console.log(email)
  //     if (phone) {
  //       customer.otp = otp;
  //       customer.otpExpiresAt = expiresAt;
  //       await customer.save();
  //       return { otp };
  //     } else if (email) {
  //       console.log('email---');
  //       customer.otp = otp;
  //       customer.otpExpiresAt = expiresAt;
  //       await customer.save();
  //       await this.emailService.sendEmail(
  //         email,
  //         'Your OTP Code',
  //         `Your OTP code is ${otp}. It is valid for 15 minutes.`,
  //       );
  //       // customer.otp = otp;
  //       // customer.otpExpiresAt = expiresAt;
  //       // await customer.save();
  //       return otp;
  //     }
  //   } else {
  //     return false;
  //   }
  // }
  async sendOtp(phone?: number, email?: string): Promise<{ otp: number }> {
    const otp = 1234; // Or use a random generator
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes validity

    if (phone) {
      const customer = await this.findOneByPhone(phone);
      if (customer) {
        customer.otp = otp;
        customer.otpExpiresAt = expiresAt;
        await customer.save();
      }
      return { otp };
    }

    if (email) {
      const customer = await this.findOneByEmail(email);
      if (customer) {
        customer.otp = otp;
        customer.otpExpiresAt = expiresAt;
        await customer.save();
      }

      await this.emailService.sendEmail(
        email,
        'Your OTP Code',
        `Your OTP code is ${otp}. It is valid for 15 minutes.`,
      );

      return { otp };
    }

    throw new BadRequestException('Phone or email is required for OTP');
  }

  // async verifyOtp(request: any, phone?: number, email?: string, otp?: number) {
  //   let customer: Customer | null;

  //   if (phone) {
  //     customer = await this.findOneByPhone(phone);
  //   } else if (email) {
  //     customer = await this.findOneByEmail(email);
  //   }
  //   // console.log("customer",customer);
  //   if (!customer) {
  //     return 'NOT_EXIST';
  //   }
  //   if (customer.isDeleted === true) {
  //     return 'ACCOUNT_DEACTIVATED';
  //   }
  //   if (customer.otp == otp && Date.now() > customer.otpExpiresAt.getTime()) {
  //     customer.otp = null;
  //     customer.otpExpiresAt = null;
  //     customer.noOfTries = 0;
  //     await customer.save();
  //     return 'OTP_EXPIRED';
  //   }
  //   if (customer.otp !== otp) {
  //     console.log(customer.otp, otp);
  //     customer.noOfTries += 1;
  //     if (customer.noOfTries >= 3) {
  //       customer.otp = null;
  //       customer.otpExpiresAt = null;
  //       customer.noOfTries = 0;
  //       await customer.save();
  //       return 'LIMIT_REACHED';
  //     } else {
  //       await customer.save();
  //       return 'INVALID_OTP';
  //     }
  //   }
  //   if (customer.otp == otp) {
  //     customer.otp = null;
  //     customer.otpExpiresAt = null;
  //     customer.noOfTries = 0;
  //     await customer.save();
  //     if (request.body.api_type == 'update_password') {
  //       return 'OTP_VERIFIED';
  //     }
  //     let req = { user: customer, body: { type: 'customer' } };
  //     request.user = customer;
  //     request.body.type = 'customer';
  //     let user = await this.authService.login(request);
  //     user.access_token = request.user.token;
  //     return user;
  //   }

  //   return 'faliure';
  //   //let token=await this.authService.login(request);
  //   //return { _id: customer._id, phone: customer.phone, email: customer.email, access_token:token };
  // }

  // finding a customer by its phone number

  // async verifyOtp(
  //   request: any,
  //   phone?: number,
  //   email?: string,
  //   otp?: number,
  //   deviceId?: string,
  // ) {
  //   const type = 'customer'; // define statically

  //   let customer: Customer | null = null;

  //   if (phone) {
  //     customer = await this.findOneByPhone(phone);
  //   } else if (email) {
  //     customer = await this.findOneByEmail(email);
  //   }

  //   const tempOtp = await this.tempOtpModel.findOne({
  //     ...(phone && { phone }),
  //     ...(email && !phone && { email }),
  //     type,
  //   });

  //   if (!tempOtp) return 'OTP_NOT_FOUND';

  //   if (Date.now() > tempOtp.otpExpiresAt.getTime()) {
  //     await this.tempOtpModel.deleteOne({ ...(phone && { phone }), ...(email && !phone && { email }), type });
  //     return 'OTP_EXPIRED';
  //   }

  //   if (tempOtp.otp !== otp) {
  //     if (customer) {
  //       customer.noOfTries += 1;
  //       if (customer.noOfTries >= 3) {
  //         await this.tempOtpModel.deleteOne({ ...(phone && { phone }), ...(email && !phone && { email }), type });
  //         customer.otp = null;
  //         customer.otpExpiresAt = null;
  //         customer.noOfTries = 0;
  //         await customer.save();
  //         return 'LIMIT_REACHED';
  //       }
  //       await customer.save();
  //     }
  //     return 'INVALID_OTP';
  //   }

  //   if (!customer) {
  //     const newCustomer = new this.customerModel({
  //       phone: tempOtp.phone ?? null,
  //       email: tempOtp.email ?? null,
  //       noOfTries: 0,
  //       isDeleted: false,
  //       isVerified: true,
  //       device_id: deviceId ?? null,
  //     });
  //     customer = await newCustomer.save();
  //   } else {
  //     customer.otp = null;
  //     customer.otpExpiresAt = null;
  //     customer.noOfTries = 0;
  //     customer.isVerified = true;

  //     if (deviceId) {
  //       if (customer.device_id && customer.device_id !== deviceId) {
  //         customer.device_id = null;
  //       }
  //       customer.device_id = deviceId;
  //     }

  //     await customer.save();
  //   }

  //   await this.tempOtpModel.deleteOne({
  //     ...(phone && { phone }),
  //     ...(email && !phone && { email }),
  //     type,
  //   });

  //   if (request.body.api_type === 'update_password') {
  //     return 'OTP_VERIFIED';
  //   }

  //   request.user = customer;
  //   request.body.type = type;

  //   const user = await this.authService.login(request);
  //   user.access_token = request.user.token;

  //   return user;
  // }

  async verifyOtp(
    request: any,
    phone?: number,
    email?: string,
    otp?: number,
    deviceId?: string,
  ) {
    const type = 'customer'; // You can change to 'rider' if reused elsewhere
    let customer: any = null;

    if (phone) {
      customer = await this.customerModel.findOne({ phone });
    } else if (email) {
      customer = await this.customerModel.findOne({ email });
    }

    // ✅ CASE 1: Customer exists
    if (customer) {
      if (!customer.isVerified) {
        if (!customer.otp || customer.otp !== otp) {
          customer.no_of_tries += 1;
          if (customer.no_of_tries >= 3) {
            customer.otp = null;
            customer.otpExpiresAt = null;
            customer.no_of_tries = 0;
            await customer.save();
            return 'LIMIT_REACHED';
          }
          await customer.save();
          return 'INVALID_OTP';
        }

        if (Date.now() > new Date(customer.otpExpiresAt).getTime()) {
          customer.otp = null;
          customer.otpExpiresAt = null;
          customer.no_of_tries = 0;
          await customer.save();
          return 'OTP_EXPIRED';
        }

        // ✅ OTP valid, mark verified
        customer.otp = null;
        customer.otpExpiresAt = null;
        customer.no_of_tries = 0;
        customer.isVerified = true;
      }

      if (deviceId) {
        if (customer.device_id && customer.device_id !== deviceId) {
          customer.device_id = null;
        }
        customer.device_id = deviceId;
      }

      await customer.save();

      if (request.body.api_type === 'update_password') {
        return 'OTP_VERIFIED';
      }
      if(customer.otp!==otp){
        return 'INVALID_OTP';
      }

      request.user = customer;
      request.body.type = type;

      const user = await this.authService.login(request);
      user.access_token = request.user.token;
      return user;
    }

    // ✅ CASE 2: New customer — check OTP in tempOtpModel
    const tempOtp = await this.tempOtpModel.findOne({
      ...(phone && { phone }),
      ...(email && !phone && { email }),
      type,
    });

    if (!tempOtp) return 'OTP_NOT_FOUND';

    if (Date.now() > tempOtp.otpExpiresAt.getTime()) {
      await this.tempOtpModel.deleteOne({
        ...(phone && { phone }),
        ...(email && !phone && { email }),
        type,
      });
      return 'OTP_EXPIRED';
    }

    if (tempOtp.otp !== otp) return 'INVALID_OTP';

    // ✅ Create new customer
    let encryptedPassword = '';
    if (tempOtp.password) {
      encryptedPassword = tempOtp.password;
    }

    const newCustomer = new this.customerModel({
      phone: tempOtp.phone ?? null,
      email: tempOtp.email ?? null,
      password: encryptedPassword ?? null,
      no_of_tries: 0,
      isDeleted: false,
      isVerified: true,
      device_id: deviceId ?? null,
    });

    customer = await newCustomer.save();

    await this.tempOtpModel.deleteOne({
      ...(phone && { phone }),
      ...(email && !phone && { email }),
      type,
    });

    if (request.body.api_type === 'update_password') {
      return 'OTP_VERIFIED';
    }

    request.user = customer;
    request.body.type = type;

    const user = await this.authService.login(request);
    user.access_token = request.user.token;

    return user;
  }

  async findOneByPhone(phone: number): Promise<Customer | null> {
    return await this.customerModel.findOne({ phone }).exec();
  }

  // finding a customer by its email
  async findOneByEmail(email: string): Promise<Customer | null> {
    return this.customerModel.findOne({ email }).exec();
  }
  async forgetPassword({ email }) {
    let data = await this.findOneByEmail(email);
    if (data) {
      const otp = await this.sendOtp(null, email);
      return { otp };
    } else {
      return false;
    }
  }
  // change password
  async changePassword(
    oldPassword: string,
    newPassword: string,
    email?: string,
  ) {
    let customer: Customer | null;
    let decryptedPassword: string;
    let encryptedPassword: string;
    let password_updated: string;
    if (email) {
      customer = await this.findOneByEmail(email);
      if (!customer) {
        return 'NOT_EXIST';
      }
      decryptedPassword = await decryptPassword(customer.password, newPassword);

      if (decryptedPassword == newPassword) {
        return 'OLD_PASSWORD';
      } else {
        encryptedPassword = await encryptPassword(newPassword);
        customer.password = encryptedPassword;
        let output = await customer.save();
        if (output) {
          return 'PASSWORD_UPDATED';
        } else {
          return 'FALIURE';
        }
      }
    } else {
      return 'NOT_EXIST';
    }
  }
  async updatePassword(
    newPassword: string,
    confirmPassword: string,
    email: string,
    old_password: string
  ) {
    const customer = await this.findOneByEmail(email);
    if (!customer) {
      return 'NOT_EXIST';
    }

    // If no existing password, allow setting it
    if (!customer.password) {
      const encPassword = await encryptPassword(newPassword);
      customer.password = encPassword;
      await customer.save();
      return { status: 'PASSWORD_SET', data: customer };
    }

    // ✅ Check if old password matches
    try {
      const decryptedPassword = await decryptPassword(customer.password, '');

      if (String(decryptedPassword) !== String(old_password)) {
        return 'Mismatch_old_password';
      }

      if (String(newPassword) === String(old_password)) {
        return 'OLD_PASSWORD';
      }

      // ✅ Encrypt and save new password
      const encPassword = await encryptPassword(newPassword);
      customer.password = encPassword;
      await customer.save();

      return { status: 'PASSWORD_UPDATED', data: customer };
    } catch (error) {
      return 'Mismatch_old_password';
    }
  }


  async addAddress(data, customer_id) {
    /********** add new address *******************/
    // if (data.type == 'add') {
    //   let address = await this.customerModel.findOne({
    //     _id: new mongoose.Types.ObjectId(customer_id),
    //     $or: [
    //       {
    //         addresses: {
    //           $elemMatch: { location_id: data.location_id },
    //         },
    //       },
    //       {
    //         addresses: {
    //           $elemMatch: { address: data.address },
    //         },
    //       },
    //     ],
    //   });
    //   if (address) {
    //     return {
    //       statusCode: 400,
    //       data: null,
    //       status: 'success',
    //       message: 'Address already exist',
    //     };
    //   } else {
    //     let output = await this.customerModel.findOneAndUpdate(
    //       { _id: new mongoose.Types.ObjectId(customer_id) },
    //       {
    //         $push: {
    //           addresses: {
    //             name: data.name,
    //             phone: data.phone,
    //             title: data.title,
    //             address: data.address,
    //             address_detail: data.address_detail,
    //             geo_location: data.geo_location,
    //             landmark: data.landmark,
    //             location_id: data.location_id,
    //           },
    //         },
    //       },
    //       { returnOriginal: false, new: true },
    //     );

    //     return {
    //       statusCode: 200,
    //       data: output,
    //       status: 'success',
    //       message: 'Address updated successfully',
    //     };
    //   }
    // }
    if (data.type === 'add') {
      //  console.log('Add type triggered');

      // Step 1: Validate required fields
      const requiredFields = [
        // 'name',
        'phone',
        'title',
        'address',
        'address_detail',
        'geo_location',
        // 'landmark',
        // 'location_id',
      ];

      for (const field of requiredFields) {
        if (
          !data[field] ||
          (typeof data[field] === 'string' && data[field].trim() === '')
        ) {
          return {
            statusCode: 400,
            data: null,
            status: 'error',
            message: `${field} is required`,
          };
        }
      }

      // Step 2: Validate phone number (basic format check)
      const phoneRegex = /^[6-9]\d{9}$/; // For Indian phone numbers
      if (!phoneRegex.test(data.phone.toString())) {
        return {
          statusCode: 400,
          data: null,
          status: 'error',
          message: 'Invalid phone number format',
        };
      }

      // Step 3: Check if address with same location_id or address already exists
      const addressExists = await this.customerModel.findOne({
        _id: new mongoose.Types.ObjectId(customer_id),
        $or: [
          { 'addresses.location_id': data.location_id },
          { 'addresses.address': data.address },
        ],
      });

      if (addressExists) {
        return {
          statusCode: 400,
          data: null,
          status: 'error',
          message: 'Address already exists',
        };
      }

      // Step 4: Push new address
      const output = await this.customerModel.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId(customer_id) },
        {
          $push: {
            addresses: {
              name: data.name,
              phone: data.phone,
              title: data.title,
              address: data.address,
              address_detail: data.address_detail,
              geo_location: data.geo_location,
              landmark: data.landmark,
              location_id: data.location_id,
            },
          },
        },
        { new: true },
      );

      return {
        statusCode: 200,
        data: output,
        status: 'success',
        message: 'Address added successfully',
      };
    }

    /********************************   old update addrerss code */
    // if (data.type == 'update') {
    //   console.log('Update type triggered');
    //   console.log('Customer ID:', customer_id);
    //   console.log('Location ID:', data.location_id);

    //   let output = await this.customerModel.findOneAndUpdate(
    //     {
    //       _id: new mongoose.Types.ObjectId(customer_id),
    //       'addresses.location_id': data.location_id,
    //     },
    //     {
    //       $set: {
    //         'addresses.$.address': data.address,
    //         'addresses.$.geo_location': data.geo_location,
    //         'addresses.$.address_detail': data.address_detail,
    //         'addresses.$.landmark': data.landmark,
    //         'addresses.$.name': data.name,
    //         'addresses.$.phone': data.phone,
    //       },
    //     },
    //     { new: true, upsert: true },
    //   );

    //   console.log('Update Output:', output);

    //   if (output) {
    //     return {
    //       statusCode: 200,
    //       data: output,
    //       status: 'success',
    //       message: 'Address updated successfully',
    //     };
    //   } else {
    //     console.log('No matching record found for update');
    //     return {
    //       statusCode: 400,
    //       data: null,
    //       status: 'success',
    //       message: 'Record does not exist',
    //     };
    //   }
    // }

    /********** update address *******************/
    if (data.type === 'update') {
      // Validate required fieldss
      const requiredFields = [
        '_id',
        // 'name',
        'phone',
        'title',
        'address',
        'geo_location',
        'location_id',
        // 'landmark',
      ];
      for (const field of requiredFields) {
        if (!data[field] || data[field].toString().trim() === '') {
          return {
            statusCode: 400,
            data: null,
            status: 'failure',
            message: `${field} should not be empty`,
          };
        }
      }

      // Validate phone number (simple 10-digit numeric check)
      const phoneRegex = /^[6-9]\d{9}$/;
      if (!phoneRegex.test(data.phone)) {
        return {
          statusCode: 400,
          data: null,
          status: 'failure',
          message: 'Invalid phone number',
        };
      }

      // Step 1: Check if customer exists
      const customer = await this.customerModel.findById(customer_id);

      if (!customer) {
        return {
          statusCode: 404,
          data: null,
          status: 'error',
          message: 'Customer not found',
        };
      }

      // Step 2: Check if address with given _id exists
      const addressExists =
        Array.isArray(customer.addresses) &&
        customer.addresses.some(
          (addr: any) => addr._id?.toString() === data._id?.toString(),
        );

      if (!addressExists) {
        return {
          statusCode: 404,
          data: null,
          status: 'error',
          message: 'Address with given ID not found',
        };
      }

      // Step 3: Proceed to update address
      const output = await this.customerModel.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(customer_id),
          'addresses._id': new mongoose.Types.ObjectId(data._id),
        },
        {
          $set: {
            'addresses.$.address': data.address,
            'addresses.$.geo_location': data.geo_location,
            'addresses.$.address_detail': data.address_detail,
            'addresses.$.landmark': data?.landmark,
            'addresses.$.name': data?.name,
            'addresses.$.phone': data.phone,
            'addresses.$.title': data.title,
            'addresses.$.location_id': data.location_id,
          },
        },
        { new: true },
      );

      return {
        statusCode: 200,
        data: output,
        status: 'success',
        message: 'Address updated successfully',
      };
    }

    /********** delete address *******************/
    // if (data.type == 'delete') {
    //   let output = await this.customerModel.findOneAndUpdate(
    //     {
    //       _id: new mongoose.Types.ObjectId(customer_id),
    //       'addresses.location_id': data.location_id,
    //     },
    //     { $pull: { addresses: { location_id: data.location_id } } },
    //     { returnOriginal: false, new: true, upsert: true },
    //   );
    //   if (output) {
    //     return {
    //       statusCode: 200,
    //       data: output,
    //       status: 'success',
    //       message: 'Address deleted successfully',
    //     };
    //   } else {
    //     console.log(output);
    //     return {
    //       statusCode: 200,
    //       data: null,
    //       status: 'faliure',
    //       message: 'Something went wrong',
    //     };
    //   }
    // }
    if (data.type === 'delete') {
      // console.log('Delete type triggered');
      // console.log('Customer ID:', customer_id);
      // console.log('Location ID:', data.location_id);

      // Step 1: Check if customer exists
      const customer = await this.customerModel.findById(customer_id);

      if (!customer) {
        return {
          statusCode: 404,
          data: null,
          status: 'error',
          message: 'Customer not found',
        };
      }

      // Step 2: Check if address with location_id exists
      const addressExists =
        Array.isArray(customer.addresses) &&
        customer.addresses.some(
          (addr: any) =>
            addr.location_id?.toString() === data.location_id?.toString(),
        );

      if (!addressExists) {
        return {
          statusCode: 404,
          data: null,
          status: 'error',
          message: 'Address with given location ID not found',
        };
      }

      // Step 3: Proceed to delete the address
      const output = await this.customerModel.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(customer_id),
          'addresses.location_id': data.location_id,
        },
        {
          $pull: { addresses: { location_id: data.location_id } },
        },
        { new: true },
      );

      if (output) {
        return {
          statusCode: 200,
          data: output,
          status: 'success',
          message: 'Address deleted successfully',
        };
      } else {
        return {
          statusCode: 500,
          data: null,
          status: 'error',
          message: 'Something went wrong while deleting address',
        };
      }
    }
  }
  async getLoggedInCustomerInfo(customer_id) {
    return await this.customerModel.findById(customer_id).exec();
  }

  async logout(req: any) {
    const customerId = req.user.id;
    const customer = await this.customerModel.findById(customerId).exec();

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    customer.lastLogin = new Date();
    await customer.save();
    return 'Logged out successfully';
  }
  async getDistenceFromRider(body) {
    return await getDistance(body.lat1, body.long1, body.lat2, body.long2);
  }
  async updateProfile(customerProfileDto, customer_id) {
    let user = await this.customerModel.findOne({
      $and: [
        { email: { $ne: null } }, // Exclude null
        { email: { $ne: '' } }, // Exclude empty string
        { email: customerProfileDto.email }, // Match the given email
      ],
      _id: { $ne: customer_id },
    });
    if (user) {
      return 'EMAIL_EXIST';
    }
    user = await this.customerModel.findOne({
      $and: [
        { phone: { $ne: null } }, // Exclude null
        { phone: { $ne: '' } }, // Exclude empty string
        { phone: customerProfileDto.phone }, // Match the given phone
      ],
      _id: { $ne: customer_id },
    });
    if (user) {
      return 'PHONE_EXIST';
    }
    return await this.customerModel.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(customer_id) },
      { $set: customerProfileDto },
      { new: true },
    );
  }
  async updateProfileImage() { }

  // start form here   of update of customer personal info
  // check for uniqueness of email and phone number
  async isEmailTaken(email: string, userId: string): Promise<boolean> {
    try {
      const customer = await this.customerModel.findOne({
        email: email,
        _id: { $ne: userId },
      });
      return !!customer;
    } catch (error) {
      console.error('Error in isEmailTaken:', error);
      throw new Error('Database query failed');
    }
  }

  async isPhoneTaken(phone: string, userId: string): Promise<boolean> {
    try {
      const customer = await this.customerModel.findOne({
        phone: phone,
        _id: { $ne: userId },
      });
      return !!customer;
    } catch (error) {
      console.error('Error in isPhoneTaken:', error);
      throw new Error('Database query failed');
    }
  }

  async updateCustomerInfo(userId: string, data: any): Promise<any> {
    try {
      const existingCustomer = await this.customerModel.findById(userId);
      if (!existingCustomer) {
        return {
          statusCode: 404,
          status: 'failure',
          data: null,
          message: 'Customer not found',
        };
      }

      const updatedCustomer = await this.customerModel.findByIdAndUpdate(
        userId,
        {
          $set: {
            name: data.name,
            email: data.email,
            phone: data.phone,
            date_of_birth: data.date_of_birth,
            gender: data.gender,
          },
        },
        { new: true },
      );

      return {
        statusCode: 200,
        status: 'success',
        data: updatedCustomer,
        message: 'Customer info updated successfully',
      };
    } catch (error) {
      console.error('Error in updateCustomerInfo:', error);
      return {
        statusCode: 500,
        status: 'failure',
        data: null,
        message: 'Something went wrong during the update',
      };
    }
  }

  // new add my shivendra
  // Check if device info matches and if the customer exists
  async checkDeviceInfo(customer_id: string, device_id: string) {
    // Validate if the device_id is in the correct format (optional, based on your use case)
    if (!this.isValidDeviceId(device_id)) {
      return {
        statusCode: 400,
        status: 'failure',
        data: null,
        message: 'Invalid device ID format',
      };
    }

    // Find the customer by ID and device_id, ensure customer is not deleted
    const customer = await this.customerModel.findOne({
      _id: new mongoose.Types.ObjectId(customer_id),
      device_id: device_id,
      isDeleted: false, // Assuming you have an isDeleted field to mark soft deletes
    });

    if (customer) {
      return {
        statusCode: 200,
        data: customer,
        status: 'success',
        message: 'Device ID matched successfully',
      };
    } else {
      return {
        statusCode: 400,
        data: null,
        status: 'failure',
        message: 'Device ID not matched or customer is deleted',
      };
    }
  }

  // Optional: Validate the device ID format (example validation, adjust as necessary)
  private isValidDeviceId(deviceId: string): boolean {
    // Example: Basic regex to validate a device ID pattern (you can adjust based on your needs)
    const deviceIdRegex = /^[a-zA-Z0-9-]+$/;
    return deviceIdRegex.test(deviceId);
  }
}
