// src/auth/customer-auth.service.ts
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CustomerService } from '../customer/customer.service';

@Injectable()
export class CustomerAuthService {
  constructor(
    private readonly customerService: CustomerService,
    private readonly jwtService: JwtService,
  ) {}

  async validateCustomer(phone: string, password: string): Promise<any> {
    const customer = await this.customerService.findOneByPhone(phone);
    // You should implement a proper password check
    if (customer) {
      const { password, ...result } = customer;
      return result;
    }
    return null;
  }

  async login(customer: any) {
    const payload = { phone: customer.phone, sub: customer.id };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
