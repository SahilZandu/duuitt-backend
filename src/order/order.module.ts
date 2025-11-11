import { Module, forwardRef } from '@nestjs/common';
import { ParcelService } from './parcel.service';
import { OrderController } from './order.controller';
import { OrderSchema } from './schema/order.schema';
import { Customer } from '../customer/schemas/customer.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { RidersModule } from '../riders/riders.module';
import { AppReviewService } from './app.service';
import { FoodService } from './food.service';
import { AppReviewSchema } from './schema/app.schema';
import { CancelledOrdersSchema } from './schema/cancelledorders.schema';
import { RideService } from './ride.service';
import { CommonService } from './common.service';
import { RiderSchema } from 'src/riders/entities/rider.schema';
import { FirebaseModule } from '../firebase/firebase-module.module';
import { LocationGateway } from 'src/common/utilities/locationGateway';
import { WalletModule } from 'src/wallet/wallet.module';
import { TopupModule } from 'src/topup/topup.module';
import mongoose from 'mongoose';
import { PaymentModule } from 'src/payment/payment.module';
import { HttpModule } from '@nestjs/axios';
import { Vendor, VendorSchema } from 'src/food/vendor/entities/vendor.schema';
import {
  FoodOrder,
  FoodOrderSchema,
} from 'src/food/food-order/entities/food-order.entity';
import {
  Restaurant,
  RestaurantSchema,
} from 'src/food/restaurant/entities/restaurant.entity';
import {
  DishItem,
  DishItemSchema,
} from 'src/food/dish-items/entities/dish-item.entity';
import { Contact, ContactSchema } from 'src/contact/entities/contact.entity';
import { EmailService } from 'src/common/utilities/send_emails';
import { DistanceRateSchema } from 'src/distance-rate/schemas/distance-rate.schema';
import { Review, ReviewSchema } from 'src/reviews/schemas/review.schema';
import {
  GoogleMapDirectionLog,
  GoogleMapDirectionLogSchema,
} from './schema/googlemap-direction-logs.schema';

@Module({
  controllers: [OrderController],
  providers: [
    ParcelService,
    AppReviewService,
    FoodService,
    RideService,
    CommonService,
    LocationGateway,
    EmailService,
  ],
  imports: [
    // WalletModule,
    HttpModule, // ✅ Add this line
    forwardRef(() => WalletModule),
    RidersModule,
    TopupModule,
    PaymentModule,
    MongooseModule.forFeature([
      { name: 'Order', schema: OrderSchema },
      { name: 'Customer', schema: Customer },
      { name: 'App', schema: AppReviewSchema },
      { name: 'CancelledOrders', schema: CancelledOrdersSchema },
      { name: 'Rider', schema: RiderSchema },
      { name: Vendor.name, schema: VendorSchema },
      { name: FoodOrder.name, schema: FoodOrderSchema },
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: DishItem.name, schema: DishItemSchema },
      { name: Contact.name, schema: ContactSchema },
      { name: 'DistanceRate', schema: DistanceRateSchema },
      { name: Review.name, schema: ReviewSchema },
      {
        name: GoogleMapDirectionLog.name,
        schema: GoogleMapDirectionLogSchema,
      },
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
  exports: [ParcelService, MongooseModule],
})
export class OrderModule {}
