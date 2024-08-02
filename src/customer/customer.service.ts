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
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class CustomerService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
  ) {}

  async create(createCustomerDto: CreateCustomerDto) {
    const existingCustomer = await this.customerRepository.findOne({
      where: { phone: createCustomerDto.phone },
    });

    if (!existingCustomer) {
      const newCustomer = this.customerRepository.create(createCustomerDto);
      await this.customerRepository.save(newCustomer);
      return newCustomer;
    } else {
      return existingCustomer;
    }
  }

  async findAll() {
    return this.customerRepository.find();
  }

  async findOne(id: string) {
    const customer = await this.customerRepository.findOne({
      where: { id: id as any },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
    return { data: customer, status: HttpStatus.ACCEPTED };
  }

  async update(id: string, updateCustomerDto: UpdateCustomerDto) {
    const customer = await this.customerRepository.preload({
      id,
      ...updateCustomerDto,
    });

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }

    return this.customerRepository.save(customer);
  }

  async remove(id: string) {
    const customer = await this.customerRepository.findOne({
      where: { id: id as any },
    });
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }

    await this.customerRepository.remove(customer);
    return { deleted: true };
  }

  async sendOtp(phone: string) {
    const customer = await this.customerRepository.findOne({
      where: { phone },
    });

    if (customer) {
      const otp = uuidv4().slice(0, 6); // Generate a 6-character OTP
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // OTP valid for 15 minutes

      // Update OTP and expiration time
      await this.customerRepository.update(
        { phone },
        { otp, otpExpiresAt: expiresAt }, // Fields to update
      );

      return { otp }; // Return OTP for demo purposes; in a real app, don't expose it
    } else {
      throw new NotFoundException(
        'Customer with this phone number does not exist',
      );
    }
  }

  async verifyOtp(phone: string, otp: string) {
    const customer = await this.customerRepository.findOne({
      where: { phone },
    });

    if (!customer || !customer.otp || !customer.otpExpiresAt) {
      throw new BadRequestException(
        'OTP has not been generated for this phone number',
      );
    }

    if (Date.now() > new Date(customer.otpExpiresAt).getTime()) {
      // Clear OTP and expiration time
      await this.customerRepository.update(
        { phone },
        { otp: null, otpExpiresAt: null },
      );
      throw new BadRequestException('OTP has expired');
    }

    if (customer.otp !== otp) {
      throw new BadRequestException('Invalid OTP');
    }

    // OTP is valid, clear it from the database
    await this.customerRepository.update(
      { phone },
      { otp: null, otpExpiresAt: null },
    );

    return await this.customerRepository.findOne({ where: { phone } });
  }

  async findOneByPhone(phone: string): Promise<Customer | undefined> {
    return this.customerRepository.findOne({ where: { phone } });
  }
}
