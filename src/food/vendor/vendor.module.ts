import { Module } from '@nestjs/common';
import { VendorService } from './vendor.service';
import { VendorController } from './vendor.controller';
import { VendorSchema } from './entities/vendor.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../auth/auth.module';
import { Vendor } from './entities/vendor.schema';
import { EmailService } from 'src/common/utilities/send_emails';
import { Customer, CustomerSchema } from 'src/customer/schemas/customer.schema';
import { Rider, RiderSchema } from 'src/riders/entities/rider.schema';
import { TeamService } from './team.service';
import { TeamSchema, Team } from './entities/team.schema';
import {
  Restaurant,
  RestaurantSchema,
} from '../restaurant/entities/restaurant.entity';
import { KycService } from './kycservice.service';
import { AdminSchema, Admin } from 'src/admin/entities/admin.entity';
import {
  VendorRequest,
  VendorRequestSchema,
} from '../vendor-requests/entities/vendorrequest.entity';
import {
  MenuGroup,
  MenuGroupSchema,
} from '../menu-group/entities/menu-group.entity';
import { HttpModule } from '@nestjs/axios';
import { FirebaseModule } from 'src/firebase/firebase-module.module';
import { DeviceToken, DeviceTokenSchema } from './entities/device-token.schema';
import { AwsS3Module } from 'src/aws-s3/aws-s3.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Customer.name, schema: CustomerSchema },
      { name: Rider.name, schema: RiderSchema },
      { name: Vendor.name, schema: VendorSchema },
      { name: Admin.name, schema: AdminSchema },
      { name: Team.name, schema: TeamSchema },
      { name: MenuGroup.name, schema: MenuGroupSchema },
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: VendorRequest.name, schema: VendorRequestSchema },
      { name: DeviceToken.name, schema: DeviceTokenSchema },
    ]),
    AuthModule,
    HttpModule,
    AwsS3Module,
    FirebaseModule.forRoot(
      {
        project_id: process.env.RIDER_PROJECT_ID,
        client_email: process.env.RIDER_CLIENT_EMAIL,
        private_key: process.env.RIDER_PRIVATE_KEY,
      },
      {
        project_id: process.env.CUSTOMER_PROJECT_ID,
        client_email: process.env.CUSTOMER_CLIENT_EMAIL,
        private_key: process.env.CUSTOMER_PRIVATE_KEY,
      },
      {
        project_id: process.env.VENDOR_PROJECT_ID,
        client_email: process.env.VENDOR_CLIENT_EMAIL,
        private_key: process.env.VENDOR_PRIVATE_KEY,
      },
    ),
  ],
  controllers: [VendorController],
  providers: [VendorService, EmailService, TeamService, KycService],
})
export class VendorModule {}
