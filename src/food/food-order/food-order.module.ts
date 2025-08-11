import { Module } from '@nestjs/common';
import { FoodOrderService } from './food-order.service';
import { FoodOrderController } from './food-order.controller';
import {
  FoodOrderSchema,
  FoodOrder,
} from '../food-order/entities/food-order.entity';
import { MongooseModule } from '@nestjs/mongoose';
import { CartSchema, Cart } from '../cart/entities/cart.entity';
import {
  DishCategory,
  DishCategorySchema,
} from '../dish-category/entities/dish-category.entity';
import {
  DishItem,
  DishItemSchema,
} from '../dish-items/entities/dish-item.entity';
import { Rider, RiderSchema } from 'src/riders/entities/rider.schema';
import { Customer, CustomerSchema } from 'src/customer/schemas/customer.schema';
import { FirebaseModule } from '../../firebase/firebase-module.module';
import { RidersService } from 'src/riders/riders.service';
import { LocationGateway } from 'src/common/utilities/locationGateway';
import { EmailService } from 'src/common/utilities/send_emails';
import { AuthService } from 'src/auth/auth.service';
import {
  RiderRequest,
  RiderRequestSchema,
} from '../../riders/entities/rider-request';
import { JwtService } from '@nestjs/jwt';
import { Vendor, VendorSchema } from '../vendor/entities/vendor.schema';
import { Admin, AdminSchema } from '../../admin/entities/admin.entity';
import { TempOtp, TempOtpSchema } from '../../customer/schemas/temp-otp.schema';
import { Team, TeamSchema } from '../vendor/entities/team.schema';
import { HttpModule } from '@nestjs/axios';
import {
  Restaurant,
  RestaurantSchema,
} from '../restaurant/entities/restaurant.entity';
import { WalletSchema } from 'src/wallet/entities/wallet.schema';
import {
  DeviceToken,
  DeviceTokenSchema,
} from '../vendor/entities/device-token.schema';
import { RestaurantPaymentSchema } from './entities/restaurant-payment.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FoodOrder.name, schema: FoodOrderSchema },
      { name: Cart.name, schema: CartSchema },
      { name: DishCategory.name, schema: DishCategorySchema },
      { name: DishItem.name, schema: DishItemSchema },
      { name: Rider.name, schema: RiderSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: RiderRequest.name, schema: RiderRequestSchema },
      { name: Vendor.name, schema: VendorSchema },
      { name: Admin.name, schema: AdminSchema },
      { name: 'TempOtp', schema: TempOtpSchema },
      { name: Team.name, schema: TeamSchema }, // new added
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: 'Wallet', schema: WalletSchema },
      { name: DeviceToken.name, schema: DeviceTokenSchema },
      { name: 'RestaurantPayment', schema: RestaurantPaymentSchema },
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
    HttpModule, // ✅ Add this line
  ],
  controllers: [FoodOrderController],
  providers: [
    FoodOrderService,
    RidersService,
    LocationGateway,
    EmailService,
    AuthService,
    JwtService,
  ],
})
export class FoodOrderModule {}
