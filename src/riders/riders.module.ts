import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RidersService } from './riders.service';
import { RidersController } from './riders.controller';
import { TempOtp, TempOtpSchema } from './../customer/schemas/temp-otp.schema';
import { Rider, RiderSchema } from './entities/rider.schema';
import { Customer, CustomerSchema } from 'src/customer/schemas/customer.schema';
import { AuthModule } from '../auth/auth.module';
import { VendorSchema, Vendor } from 'src/food/vendor/entities/vendor.schema';
import { AdminSchema, Admin } from 'src/admin/entities/admin.entity';
import { RiderRequest, RiderRequestSchema } from './entities/rider-request';
import { FirebaseModule } from 'src/firebase/firebase-module.module';
import { HttpModule } from '@nestjs/axios'; // ✅ Add this import
import { AwsS3Module } from 'src/aws-s3/aws-s3.module';
import { Wallet, WalletSchema } from 'src/wallet/entities/wallet.schema';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Customer.name, schema: CustomerSchema },
      { name: Rider.name, schema: RiderSchema },
      { name: 'TempOtp', schema: TempOtpSchema },
      { name: Vendor.name, schema: VendorSchema },
      { name: Admin.name, schema: AdminSchema },
      { name: RiderRequest.name, schema: RiderRequestSchema },
      { name: Wallet.name, schema: WalletSchema },
    ]),
    FirebaseModule.forRoot(
      {
        project_id: process.env.FIREBASE_RIDER_PROJECT_ID,
        client_email: process.env.FIREBASE_RIDER_CLIENT_EMAIL,
        private_key: process.env.FIREBASE_RIDER_PRIVATE_KEY,
      },
      {
        project_id: process.env.FIREBASE_CUSTOMER_PROJECT_ID,
        client_email: process.env.FIREBASE_CUSTOMER_CLIENT_EMAIL,
        private_key: process.env.FIREBASE_CUSTOMER_PRIVATE_KEY,
      },
      {
        project_id: process.env.FIREBASE_VENDOR_PROJECT_ID,
        client_email: process.env.FIREBASE_VENDOR_CLIENT_EMAIL,
        private_key: process.env.FIREBASE_VENDOR_PRIVATE_KEY,
      },
    ),
    AuthModule,
    HttpModule, // ✅ Add this line
    AwsS3Module,
  ],
  controllers: [RidersController],
  providers: [RidersService],
  exports: [RidersService],
})
export class RidersModule {}
