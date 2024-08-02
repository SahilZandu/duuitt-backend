// src/auth/strategies/local.strategy.ts
import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { CustomerAuthService } from '../customer-auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: CustomerAuthService) {
    super({
      usernameField: 'username',
      passwordField: 'password',
    });
  }

  async validate(username: string, password?: string): Promise<any> {
    console.log('LocalStrategy validate:', { username, password });
    let customer;

    if (this.isEmail(username)) {
      // Email-based login
      console.log('email based login');
      if (!password) {
        throw new UnauthorizedException(
          'Password is required for email login.',
        );
      }
      customer = await this.authService.validateCustomerByEmail(
        username,
        password,
      );
    } else {
      // Phone number-based login
      console.log('phone no based login');
      customer = await this.authService.validateCustomerByPhone(username);
    }

    if (!customer) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    console.log('Customer authenticated:', customer);
    return customer;
  }

  private isEmail(username: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(username);
  }
}
