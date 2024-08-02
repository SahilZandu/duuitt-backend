// src/auth/auth.controller.ts
import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Public } from 'src/common/decorators/public.decorator';
import { CustomerAuthService } from '../auth/customer-auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly customerAuthService: CustomerAuthService) {}

  @Public()
  @UseGuards(AuthGuard('local'))
  @Post('login')
  async login(@Request() req) {
    return this.customerAuthService.login(req.user);
  }
}
