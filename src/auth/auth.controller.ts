// src/auth/auth.controller.ts
import {
  Controller,
  Post,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Public } from 'src/common/decorators/public.decorator';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  // @UseGuards(AuthGuard('local'))
  @Post('login')
  async login(@Request() req) {
    console.log("hitt")
    let data = await this.authService.login(req);

    return {
      statusCode: 200,
      data: data,
      status: 'success',
      message: 'Otp send successfully',
    };
  }
}
