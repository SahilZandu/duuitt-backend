import { Module } from '@nestjs/common';
import { VendorService } from './vendor.service';
import { VendorController } from './vendor.controller';
import {VendorSchema} from "./entities/vendor.schema"
import { MongooseModule } from '@nestjs/mongoose';
import {AuthModule} from "../../auth/auth.module"
import { Vendor } from './entities/vendor.schema';
import { EmailService } from 'src/common/utilities/send_emails';
@Module({
  imports: [
    MongooseModule.forFeature([
    { name: Vendor.name, schema: VendorSchema },

  ]),
  AuthModule,
],
  controllers: [VendorController],
  providers: [VendorService,EmailService],
})
export class VendorModule {}
