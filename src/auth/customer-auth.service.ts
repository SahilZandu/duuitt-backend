// src/auth/customer-auth.service.ts
import { BadRequestException, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CustomerService } from '../customer/customer.service';
import { decryptPassword } from 'src/common/utilities/encrypting_&_decrypting_password';
import { InjectRepository } from '@nestjs/typeorm';
import { Customer } from 'src/customer/entities/customer.entity';
import { Repository } from 'typeorm';

@Injectable()
export class CustomerAuthService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    private readonly customerService: CustomerService,
    private readonly jwtService: JwtService,
  ) {}

  // Validate customer by phone number
  async validateCustomerByPhone(phone: string): Promise<any> {
    console.log(
      '🚀 ~ CustomerAuthService ~ validateCustomerByPhone ~ phone:',
      phone,
    );
    const customer = await this.customerService.findOneByPhone(phone);
    console.log(
      '🚀 ~ CustomerAuthService ~ validateCustomerByPhone ~ customer:',
      customer,
    );
    if (customer) {
      // Returning the customer without the password
      const { password, ...result } = customer;
      return result;
    }
    return null;
  }

  // Validate customer by email and password
  async validateCustomerByEmail(email: string, password: string): Promise<any> {
    console.log('email -- ', email, 'password -- ', password);
    const customer = await this.customerService.findOneByEmail(email);
    if (
      customer &&
      (await this.validatePassword(customer.password, password))
    ) {
      // Returning the customer without the password
      const { password, ...result } = customer;
      return result;
    }
    return null;
  }

  // Implement a method to validate the provided password with the stored one
  private async validatePassword(
    storedPassword: string,
    providedPassword: string,
  ): Promise<boolean> {
    const decryptedPassword: string = await decryptPassword(
      storedPassword,
      providedPassword,
    );
    return providedPassword === decryptedPassword;
  }

  async login(customer: any) {
    if (customer.isLoggedIn) {
      throw new BadRequestException('You are already logged in');
    }
    const payload = {
      email: customer.email,
      phone: customer.phone,
      sub: customer._id,
    };
    console.log('login time payload -- ', payload);
    const token: string = this.jwtService.sign(payload);
    await this.customerRepository.update(
      {
        [customer.phone ? 'phone' : 'email']: customer.phone || customer.email,
      },
      { token },
    );
    return {
      access_token: token,
    };
  }
}
