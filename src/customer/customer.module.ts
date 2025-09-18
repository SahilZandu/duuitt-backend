// src/customer/customer.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CustomerService } from './customer.service';
import { CustomerController } from './customer.controller';
import { Customer, CustomerSchema } from './schemas/customer.schema';
import { TempOtp, TempOtpSchema } from './schemas/temp-otp.schema';
import { EmailService } from 'src/common/utilities/send_emails';
import { AuthModule } from '../auth/auth.module';
import { JwtService } from '@nestjs/jwt';
import { RidersService } from 'src/riders/riders.service';
import { Rider, RiderSchema } from 'src/riders/entities/rider.schema';
import { LocalStrategy } from '../auth/strategies/local.strategy';
import { JwtStrategy } from '../auth//strategies/jwt.strategy';
import { AuthService } from '../auth/auth.service';
import { VendorSchema, Vendor } from 'src/food/vendor/entities/vendor.schema';
import { VendorService } from 'src/food/vendor/vendor.service';
import { AdminSchema, Admin } from 'src/admin/entities/admin.entity';
import { WalletModule } from 'src/wallet/wallet.module';
import { HttpModule } from '@nestjs/axios';
import { AwsS3Module } from 'src/aws-s3/aws-s3.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Customer.name, schema: CustomerSchema },
      { name: Rider.name, schema: RiderSchema },
      { name: 'TempOtp', schema: TempOtpSchema },
      { name: Vendor.name, schema: VendorSchema },
      { name: Admin.name, schema: AdminSchema },
    ]),
    AuthModule,
    WalletModule,
    HttpModule, // ✅ Add this line
    AwsS3Module,
  ],
  controllers: [CustomerController],
  providers: [CustomerService],
  exports: [CustomerService], // Export MongooseModule to make it available for other modules
})
export class CustomerModule {}
