// src/customer/customer.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  HttpStatus,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from './entities/customer.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
// import { v4 as uuidv4 } from 'uuid';
import { EmailService } from 'src/common/utilities/send_emails';
import {
  decryptPassword,
  encryptPassword,
} from 'src/common/utilities/encrypting_&_decrypting_password';
import { ObjectId } from 'mongodb';
import { generateNumericOtp } from 'src/common/utilities/generateOtp';

@Injectable()
export class CustomerService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    private readonly emailService: EmailService,
  ) {}

  // creating a customer
  async create(createCustomerDto: CreateCustomerDto) {
    let existingCustomer: Customer;
    let newCustomer: Customer;

    if (createCustomerDto.phone) {
      existingCustomer = await this.customerRepository.findOne({
        where: { phone: createCustomerDto.phone, isDeleted: false },
      });
    } else if (createCustomerDto.email) {
      if (!createCustomerDto.password) {
        throw new BadRequestException('Please provide password');
      }
      // if (typeof createCustomerDto.password !== 'string') {
      //   throw new BadRequestException('Password should be a string');
      // }
      existingCustomer = await this.customerRepository.findOne({
        where: { email: createCustomerDto.email, isDeleted: false },
      });
    } else {
      throw new BadRequestException('Please provide either phone or email');
    }

    if (!existingCustomer) {
      if (createCustomerDto.phone) {
        newCustomer = this.customerRepository.create({
          ...createCustomerDto,
          isDeleted: false,
          createdAt: new Date(),
        });
        await this.customerRepository.save({
          ...newCustomer,
          isDeleted: false,
          createdAt: new Date(),
        });
      } else if (createCustomerDto.email) {
        const encryptedPassword = await encryptPassword(
          createCustomerDto.password,
        );
        newCustomer = this.customerRepository.create({
          ...createCustomerDto,
          isDeleted: false,
        });
        await this.customerRepository.save({
          ...createCustomerDto,
          password: encryptedPassword,
          isDeleted: false,
          createdAt: new Date(),
        });
      }
      const { _id, email, lastLogin, phone } = newCustomer;
      return { _id, email, lastLogin, phone };
    } else {
      const { _id, email, lastLogin, phone } = existingCustomer;
      return { _id, email, lastLogin, phone };
    }
  }

  // Finding customers with limit and skip for pagination and selective field retrieval
  async findAll(limit: number = 10, page: number = 1, selectFields?: string[]) {
    const skip = (page - 1) * limit;

    // Type assertion for selectFields
    const select =
      selectFields && selectFields.every((field) => field in Customer)
        ? (selectFields as (keyof Customer)[])
        : undefined;

    const [customers, total] = await this.customerRepository.findAndCount({
      where: {
        isDeleted: false,
      },
      skip,
      take: limit,
      order: { _id: 'ASC' },
      select,
    });

    return {
      customers,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  // finding specific customer by it's _id
  async findOne(_id: string) {
    const customer = await this.customerRepository.findOne({
      where: { _id: new ObjectId(_id), isDeleted: false },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${_id} not found`);
    }
    return { data: customer, status: HttpStatus.ACCEPTED };
  }

  // updating a customer
  async update(_id: string, updateCustomerDto: UpdateCustomerDto) {
    const customer = await this.customerRepository.preload({
      _id: new ObjectId(_id),
      ...updateCustomerDto,
      updatedAt: new Date(),
    });

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${_id} not found`);
    }

    return this.customerRepository.save(customer);
  }

  // deleting a customer
  async remove(_id: string) {
    const customer = await this.customerRepository.findOne({
      where: { _id: new ObjectId(_id) },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${_id} not found`);
    }

    customer.isDeleted = true;
    await this.customerRepository.save(customer);
    return { deleted: true };
  }

  // sending an OTP to a customer
  async sendOtp(phone?: string, email?: string) {
    let customer: Customer;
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
      // Generate a 4-digit numeric OTP
      otp = generateNumericOtp(4);

      if (phone) {
        // Update OTP and expiration time in the database
        await this.customerRepository.update(
          { phone },
          { otp, otpExpiresAt: expiresAt },
        );
        return { otp }; // Return OTP for demo purposes; in a real app, don't expose it
      } else if (email) {
        // Send OTP via email
        await this.emailService.sendEmail(
          email,
          'Your OTP Code',
          `Your OTP code is ${otp}. It is valid for 15 minutes.`,
        );
        // Update OTP and expiration time in the database
        await this.customerRepository.update(
          { email },
          { otp, otpExpiresAt: expiresAt },
        );
        return 'OTP has been sent successfully';
      }
    } else {
      throw new NotFoundException(
        'Customer with this phone number or email does not exist',
      );
    }
  }

  async verifyOtp(phone?: string, email?: string, otp?: number) {
    let customer: Customer;

    // Find customer based on phone or email
    if (phone) {
      customer = await this.findOneByPhone(phone);
    } else if (email) {
      customer = await this.findOneByEmail(email);
    } else {
      throw new BadRequestException(
        'Please provide either phone number or email',
      );
    }

    // Check if customer exists and has an OTP
    if (!customer || customer.otp === null || customer.otpExpiresAt === null) {
      throw new BadRequestException(
        'OTP has not been generated for this phone number or email',
      );
    }

    // Check if OTP has expired
    if (Date.now() > new Date(customer.otpExpiresAt).getTime()) {
      // Clear OTP and expiration time
      await this.customerRepository.update(
        { [phone ? 'phone' : 'email']: phone || email },
        { otp: null, otpExpiresAt: null, noOfTries: 0 }, // Reset attempts
      );
      throw new BadRequestException('OTP has expired');
    }

    // Check if OTP is valid
    if (customer.otp !== otp) {
      // Increment number of attempts
      customer.noOfTries += 1;

      // Check if the maximum number of attempts has been reached
      if (customer.noOfTries >= 3) {
        // Clear OTP and expiration time, reset attempts
        await this.customerRepository.update(
          { [phone ? 'phone' : 'email']: phone || email },
          { otp: null, otpExpiresAt: null, noOfTries: 0 }, // Reset attempts
        );
        throw new BadRequestException(
          'Maximum OTP attempts reached. Please resend OTP.',
        );
      } else {
        await this.customerRepository.update(
          { [phone ? 'phone' : 'email']: phone || email },
          { noOfTries: customer.noOfTries },
        );
        throw new BadRequestException('Invalid OTP');
      }
    }

    // OTP is valid, clear it from the database and reset attempts
    await this.customerRepository.update(
      { [phone ? 'phone' : 'email']: phone || email },
      { otp: null, otpExpiresAt: null, noOfTries: 0 }, // Reset attempts
    );

    return { _id: customer._id, phone: customer.phone, email: customer.email };
  }

  // finding a customer by it's phone number
  async findOneByPhone(phone: string): Promise<Customer | undefined> {
    return this.customerRepository.findOne({
      where: { phone, isDeleted: false },
    });
  }

  // finding a customer by it's email
  async findOneByEmail(email: string): Promise<Customer | undefined> {
    return this.customerRepository.findOne({
      where: { email, isDeleted: false },
    });
  }

  // change password
  async changePassword(
    phone: string,
    oldPassword: string,
    newPassword: string,
    email?: string,
  ) {
    try {
      let customer: Customer;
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
          await this.customerRepository.update(
            { phone },
            { password: encryptedPassword },
          );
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
          await this.customerRepository.update(
            { email },
            { password: encryptedPassword },
          );
        }
      }
      return 'Password has been changed successfully';
    } catch (error) {
      throw new BadRequestException('Something went wrong');
    }
  }
  async addAddress(updateCustomerDto,request){

    const customer = await this.customerRepository.findOneBy({ _id:new ObjectId(request.user.id) });

    Object.assign(customer, updateCustomerDto);
     return await this.customerRepository.save(customer);

    }
  async getLoggedInCustomerInfo(req: any) {
    const customerId = req.user.id;
    return await this.customerRepository.findOne({
      where: { _id: new ObjectId(customerId) },
      select: {
        _id: true,
        phone: true,
        email: true,
        addresses: true,
      },
    });
  }
}
