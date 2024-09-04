import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from '../auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(
    private authService: AuthService,
    // private riderAuthService: RiderAuthService,
  ) {
    super({
      usernameField: 'username', // Can be email or phone number
      passwordField: 'password',
      passReqToCallback: true, // Pass the request to the callback to access 'type'
    });
  }

  async validate(
    req: Request,
    username: string,
    password: string,
  ): Promise<any> {
    const { type } = req.body;
    let user;
     console.log("which will work first local strategy " );
    if (this.isEmail(username)) {
      if (!password) {
        throw new UnauthorizedException(
          'Password is required for email login.',
        );
      }
      user = await this.authService.validateCustomerByEmail(
        type,
        username,
        password,
      );
    } else {
      user = await this.authService.validateCustomerByPhone(type, username);
    }
    if (!user) {
      throw new UnauthorizedException('Invalid credentials.');
    }
    return user;
  }
  private isEmail(username: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(username);
  }
}
