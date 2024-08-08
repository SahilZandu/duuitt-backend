// src/auth/customer-auth.service.ts
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CustomerService } from '../customer/customer.service';
import { decryptPassword } from 'src/common/utilities/encrypting_&_decrypting_password';
import { InjectRepository } from '@nestjs/typeorm';
import { Customer } from 'src/customer/entities/customer.entity';
import { Repository } from 'typeorm';
import { RidersService } from 'src/riders/riders.service';
import { Rider } from 'src/riders/entities/rider.entity';
import { encryptToken } from 'src/common/utilities/encrypting_&_decrypting_token';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    @InjectRepository(Rider)
    private readonly riderRepositroy: Repository<Rider>,
    private readonly customerService: CustomerService,
    private readonly riderService: RidersService,
    private readonly jwtService: JwtService,
  ) {}

  // Validate customer by phone number
  async validateCustomerByPhone(type: string, phone: string): Promise<any> {
    if (type === 'customer') {
      const customer = await this.customerService.findOneByPhone(phone);

      if (customer) {
        // Returning the customer without the password
        const { password, ...result } = customer;
        return result;
      }
    } else if (type === 'rider') {
      const rider = await this.riderService.findOneByPhone(phone);

      if (rider) {
        // Returning the rider without the password
        const { password, ...result } = rider;
        return result;
      }
    }
    return null;
  }

  // Validate customer by email and password
  async validateCustomerByEmail(
    type: string,
    email: string,
    password: string,
  ): Promise<any> {
    if (type === 'customer') {
      const customer = await this.customerService.findOneByEmail(email);
      if (
        customer &&
        (await this.validatePassword(customer.password, password))
      ) {
        // Returning the customer without the password
        const { password, ...result } = customer;
        return result;
      }
    } else if (type === 'rider') {
      const rider = await this.riderService.findOneByEmail(email);
      if (rider && (await this.validatePassword(rider.password, password))) {
        // Returning the rider without the password
        const { password, ...result } = rider;
        return result;
      }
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

  async login(req: any) {
    console.log('req body -- ', req.body);
    if (req.body.type === 'customer') {
      const customer = req.user;
      if (customer.isLoggedIn) {
        throw new BadRequestException('You are already logged in');
      }
      const payload = {
        email: customer.email,
        phone: customer.phone,
        sub: customer._id,
        type: req.body.type,
      };
      let token: string = this.jwtService.sign(payload);
      token = encryptToken(token);

      await this.customerRepository.update(
        {
          [customer.phone ? 'phone' : 'email']:
            customer.phone || customer.email,
        },
        { lastLogin: new Date() },
      );
      return {
        access_token: token,
      };
    } else if (req.body.type === 'rider') {
      const rider = req.user;
      if (rider.isLoggedIn) {
        throw new BadRequestException('You are already logged in');
      }
      const payload = {
        email: rider.email,
        phone: rider.phone,
        sub: rider._id,
        type: req.body.type,
      };
      let token: string = this.jwtService.sign(payload);
      token = encryptToken(token); // Encrypt the token here

      await this.riderRepositroy.update(
        {
          [rider.phone ? 'phone' : 'email']: rider.phone || rider.email,
        },
        { lastLogin: new Date() },
      );
      return {
        access_token: token,
      };
    }
  }
}
