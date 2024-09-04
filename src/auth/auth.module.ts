// src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { LocalStrategy } from './strategies/local.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';
import { ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Customer, CustomerSchema } from 'src/customer/schemas/customer.schema';
import { AuthService } from './auth.service';
import { RidersService } from 'src/riders/riders.service';
import { Rider, RiderSchema } from 'src/riders/entities/rider.schema';
import { CustomerService } from 'src/customer/customer.service';
import { EmailService } from 'src/common/utilities/send_emails';
import { JwtService } from '@nestjs/jwt';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Customer.name, schema: CustomerSchema },
    ]),
    MongooseModule.forFeature([{ name: Rider.name, schema: RiderSchema }]),
    PassportModule,
    JwtModule.registerAsync({
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: configService.get<string>('JWT_EXPIRATION') },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    RidersService,
    CustomerService,
    EmailService,
    LocalStrategy,
    JwtStrategy,
    JwtService
  ],
  exports: [AuthService],
})
export class AuthModule {}
