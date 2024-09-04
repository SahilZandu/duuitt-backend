import {
  Injectable,
  Inject,
  forwardRef,
  NotFoundException,
  BadRequestException,
  HttpStatus,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import mongoose,{ Model } from 'mongoose';
import { Customer } from './schemas/customer.schema';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { EmailService } from 'src/common/utilities/send_emails';
import {
  decryptPassword,
  encryptPassword,
} from 'src/common/utilities/encrypting_&_decrypting_password';
import { generateNumericOtp } from 'src/common/utilities/generateOtp';
import { getDistance } from "../common/utilities/locationService"
import {AuthService} from "../auth/auth.service"

@Injectable()
export class CustomerService {
  
  constructor(
    
    @InjectModel(Customer.name)
    private readonly customerModel: Model<Customer>,
    private readonly emailService: EmailService,
    @Inject(forwardRef(() => AuthService))
    private readonly authService: AuthService,
  ) { }



  // creating a customer
  async create(createCustomerDto: CreateCustomerDto, request: any) {
    let existingCustomer: Customer | null;

    if (createCustomerDto.phone) {
      existingCustomer = await this.customerModel
        .findOne({
          phone: createCustomerDto.phone,
          isDeleted: false,
        })
        .exec();
    } else if (createCustomerDto.email) {
      if (!createCustomerDto.password) {
        throw new BadRequestException('Please provide a password');
      }
      existingCustomer = await this.customerModel
        .findOne({
          email: createCustomerDto.email,
          isDeleted: false,
        })
        .exec();
    } else {
      throw new BadRequestException('Please provide either phone or email');
    }

    if (!existingCustomer) {
      const newCustomer = new this.customerModel({
        ...createCustomerDto,
        isDeleted: false,
        createdAt: new Date(),

      });

      if (createCustomerDto.password) {
        newCustomer.password = await encryptPassword(
          createCustomerDto.password,
        );
      }
      await newCustomer.save();
      const { _id, email, lastLogin, phone } = newCustomer;
      const otp = await this.sendOtp(phone,email)
      return { _id, email, lastLogin, phone, otp };
    } else {
      const { _id, email, lastLogin, phone } = existingCustomer;
      const otp = await this.sendOtp( phone,email)
      return { _id, email, lastLogin, phone, otp };
    }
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
      .findOne({
        _id,
        isDeleted: false,
      })
      .exec();

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${_id} not found`);
    }
    return { data: customer, status: HttpStatus.ACCEPTED };
  }

  // updating a customer
  async update(_id: string, updateCustomerDto: UpdateCustomerDto) {
    const customer = await this.customerModel
      .findOneAndUpdate(
        { _id },
        { ...updateCustomerDto, updatedAt: new Date() },
        { new: true },
      )
      .exec();

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${_id} not found`);
    }

    return customer;
  }

  // deleting a customer
  async remove(_id: string) {
    const customer = await this.customerModel
      .findOne({
        _id,
      })
      .exec();

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${_id} not found`);
    }

    customer.isDeleted = true;
    await customer.save();
    return { deleted: true };
  }

  // sending an OTP to a customer
  async sendOtp(phone?: string, email?: string) {
    let customer: Customer | null;
    let otp: number;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // OTP valid for 15 minutes

    if (phone) {
      customer = await this.findOneByPhone(phone);
    } else if (email) {
      customer = await this.findOneByEmail(email);
    } else {
      throw new BadRequestException(
        'Please provide either phone number or email',
      );
    }

    if (customer) {
      // otp = generateNumericOtp(4);
      otp = 1234;

      if (phone) {
        customer.otp = otp;
        customer.otpExpiresAt = expiresAt;
        await customer.save();
        return { otp };
      } else if (email) {
        await this.emailService.sendEmail(
          email,
          'Your OTP Code',
          `Your OTP code is ${otp}. It is valid for 15 minutes.`,
        );
        customer.otp = otp;
        customer.otpExpiresAt = expiresAt;
        await customer.save();
        return otp;
      }
    } else {
      throw new NotFoundException(
        'Customer with this phone number or email does not exist',
      );
    }
  }

  async verifyOtp(request:any,phone?: string, email?: string, otp?: number) {
    let customer: Customer | null;

    if (phone) {
      customer = await this.findOneByPhone(phone);
    } else if (email) {
      customer = await this.findOneByEmail(email);
    } else {
      throw new BadRequestException(
        'Please provide either phone number or email',
      );
    }

    if (!customer || !customer.otp || !customer.otpExpiresAt) {
      throw new BadRequestException(
        'OTP has not been generated for this phone number or email',
      );
    }

    if (Date.now() > customer.otpExpiresAt.getTime()) {
      customer.otp = null;
      customer.otpExpiresAt = null;
      customer.noOfTries = 0;
      await customer.save();
      throw new BadRequestException('OTP has expired');
    }

    if (customer.otp !== otp) {
      customer.noOfTries += 1;

      if (customer.noOfTries >= 3) {
        customer.otp = null;
        customer.otpExpiresAt = null;
        customer.noOfTries = 0;
        await customer.save();
        throw new BadRequestException(
          'Maximum OTP attempts reached. Please resend OTP.',
        );
      } else {
        await customer.save();
        throw new BadRequestException('Invalid OTP');
      }
    }
    customer.otp = null;
    customer.otpExpiresAt = null;
    customer.noOfTries = 0;
    await customer.save();
    let token=await this.authService.login(request);
    return { _id: customer._id, phone: customer.phone, email: customer.email, access_token:token };
  }

  // finding a customer by its phone number
  async findOneByPhone(phone: string): Promise<Customer | null> {
    return await this.customerModel.findOne({ phone, isDeleted: false }).exec();
  }

  // finding a customer by its email
  async findOneByEmail(email: string): Promise<Customer | null> {
    return this.customerModel.findOne({ email, isDeleted: false }).exec();
  }
  async forgetPassword({email}){
    return await this.findOneByEmail(email)
  }
  // change password
  async changePassword(
    oldPassword: string,
    newPassword: string,
    phone?: string,
    email?: string,
  ) {
    try {
      let customer: Customer | null;
      let decryptedPassword: string;
      let encryptedPassword: string;

      if (phone) {
        customer = await this.findOneByPhone(phone);
        decryptedPassword = await decryptPassword(
          customer.password,
          oldPassword,
        );
        if (decryptedPassword !== oldPassword) {
          throw new BadRequestException(
            'Invalid old password, Please provide correct password',
          );
        } else {
          encryptedPassword = await encryptPassword(newPassword);
          customer.password = encryptedPassword;
          await customer.save();
        }
      } else if (email) {
        customer = await this.findOneByEmail(email);
        decryptedPassword = await decryptPassword(
          customer.password,
          oldPassword,
        );
        if (decryptedPassword !== oldPassword) {
          throw new BadRequestException(
            'Invalid old password, Please provide correct password',
          );
        } else {
          encryptedPassword = await encryptPassword(newPassword);
          customer.password = encryptedPassword;
          await customer.save();
        }
      }
      return 'Password has been changed successfully';
    } catch (error) {
      throw new BadRequestException('Something went wrong');
    }
  }

  async addAddress(data,request){
    /********** add new address *******************/
    if(data.type=='add'){
      let address= await this.customerModel.findOne({"_id":new mongoose.Types.ObjectId(request.user.id), 
                   "addresses.title":data.title})
        if(address){
          return {
            "statusCode":HttpStatus.OK,
            "data":null,
            "status":"faliure",
            "message":"Address already exist"
           }
        }
        else{
          let output= await this.customerModel.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(request.user.id)},
          {$push:{"addresses":{"title":data.title,'address':data.address}}}, 
          { returnOriginal: false ,new: true, upsert: true})
          return {
            "statusCode":HttpStatus.OK,
            "data":output,
            "status":"success",
            "message":""
           }
        }
    }
  /******************************** */
    if(data.type=='update'){
    let output= await this.customerModel.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(request.user.id)
        , 'addresses.title':data.title},
       {$set:{"addresses.$.address":data.address}}, 
      { new: true });
       if(output){
        return {
          "statusCode":HttpStatus.OK,
          "data":output,
          "status":"success",
          "message":"Address updated successfully"
         }
       }
       else{
        return {
          "statusCode":HttpStatus.OK,
          "data":null,
          "status":"faliure",
          "message":"Record does not exist"
         }
       }
    }
    if(data.type=='delete'){
      let output= await this.customerModel.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(request.user.id)},
      {$pull:{"addresses":{"title":data.title}}}, 
      { returnOriginal: false ,new: true, upsert: true})
      if(output){
        return {
          "statusCode":HttpStatus.OK,
          "data":output,
          "status":"success",
          "message":"Address deleted successfully"
         }
      }
      else{
        return {
          "statusCode":HttpStatus.OK,
          "data":null,
          "status":"faliure",
          "message":"Something went wrong"
         }
      }
    }
   
  
   }

  async getLoggedInCustomerInfo(req: any) {
    const customerId = req.user.id;
    return await this.customerModel.findById(customerId).exec();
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
    return await getDistance(body.lat1, body.long1, body.lat2, body.long2)
  }
}
