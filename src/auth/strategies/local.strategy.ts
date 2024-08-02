// src/auth/strategies/local.strategy.ts
import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { CustomerAuthService } from '../customer-auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: CustomerAuthService) {
    super({ usernameField: 'phone', passwordField: 'phone' });
  }

  async validate(phone: string, password: string): Promise<any> {
    const customer = await this.authService.validateCustomer(phone, password);
    if (!customer) {
      throw new UnauthorizedException();
    }
    return customer;
  }
}
