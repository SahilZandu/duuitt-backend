import { Module } from '@nestjs/common';
import { VendorService } from './vendor.service';
import { VendorController } from './vendor.controller';
import {VendorSchema} from "./entities/vendor.schema"
import { MongooseModule } from '@nestjs/mongoose';
import {AuthModule} from "../../auth/auth.module"
import { Vendor } from './entities/vendor.schema';
import { EmailService } from 'src/common/utilities/send_emails';
import { AuthService } from 'src/auth/auth.service';
import { Customer, CustomerSchema } from 'src/customer/schemas/customer.schema';
import { Rider, RiderSchema } from 'src/riders/entities/rider.schema';
import { JwtService } from '@nestjs/jwt';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Customer.name, schema: CustomerSchema },
      { name: Rider.name, schema: RiderSchema },
      { name: Vendor.name, schema: VendorSchema },

  ]),
  AuthModule
],
  controllers: [VendorController],
  providers: [VendorService,EmailService,AuthService,JwtService],
})
export class VendorModule {}
