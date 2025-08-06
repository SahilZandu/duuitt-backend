import { Module } from '@nestjs/common';
import { VendorRequestService } from './vendor-requests.service';
import { RequestsController } from './vendor-requests.controller';
import { MongooseModule } from '@nestjs/mongoose';
import {
  VendorRequest,
  VendorRequestSchema,
} from './entities/vendorrequest.entity';
import { Vendor, VendorSchema } from '../vendor/entities/vendor.schema';
import { FirebaseModule } from '../../firebase/firebase-module.module';
import {
  Restaurant,
  RestaurantSchema,
} from '../restaurant/entities/restaurant.entity';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: VendorRequest.name, schema: VendorRequestSchema },
      { name: Vendor.name, schema: VendorSchema },
      { name: Restaurant.name, schema: RestaurantSchema },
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
  ],
  controllers: [RequestsController],
  providers: [VendorRequestService],
})
export class VendorRequestsModule {}
