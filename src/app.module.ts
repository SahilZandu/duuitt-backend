import {
  MiddlewareConsumer,
  Module,
  OnModuleInit,
  RequestMethod,
} from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { CustomerModule } from './customer/customer.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { logger } from './logger.config';
import { EmailService } from './common/utilities/send_emails';
import { OrderModule } from './order/order.module';
import { RidersModule } from './riders/riders.module';
import { AuthMiddleware } from './auth-middleware/auth-middleware.middleware';
import { ResponseInterceptor } from './common/interceptors/reponse.interceptor';
import { JwtService } from '@nestjs/jwt';
import { Customer, CustomerSchema } from './customer/schemas/customer.schema';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { Rider, RiderSchema } from './riders/entities/rider.schema';
import { VendorModule } from './food/vendor/vendor.module';
import { VendorSchema, Vendor } from 'src/food/vendor/entities/vendor.schema';
import { LocationGateway } from './common/gateways/Location.gateway';
import { FoodItemModule } from './food/food-item/food-item.module';
import { ChatGateway } from './common/gateways/Chat.gateway';
import { TestModule } from './test/test.module';
import { FirebaseModule } from './firebase/firebase-module.module';
import { Test, TestSchema } from 'src/test/entities/test.entity';
import { Chat, ChatSchema } from 'src/order/schema/chat.schema';
import { ManuGroupModule } from './food/menu-group/menu-group.module';
import { RestaurantModule } from './food/restaurant/restaurant.module';
import { DishCategoryModule } from './food/dish-category/dish-category.module';
import { DishItemsModule } from './food/dish-items/dish-items.module';
import { VendorRequestsModule } from './food/vendor-requests/vendorrequests.module';
import { AdminModule } from './admin/admin.module';
import { AdminSchema, Admin } from './admin/entities/admin.entity';
import { MenuFoodItemModule } from './food/menu-food-item/manu-food-item.module';
import { CartModule } from './food/cart/cart.module';
import { AddonModule } from './food/addon/addon.module';
import { DishesModule } from './food/dishes/dishes.module';
import { FoodOrderModule } from './food/food-order/food-order.module';
import { CuisineModule } from './food/cuisine/cuisine.module';
import { ReviewModule } from './reviews/review.module';
import { OfferModule } from './offers/offer.module';
import { PaymentModule } from './payment/payment.module';
import { GiftcardModule } from './giftcard/giftcard.module';
// import { WalletController } from './wallet/wallet.controller';
// import { WalletService } from './wallet/wallet.service';
import { WalletModule } from './wallet/wallet.module';
import { TopupModule } from './topup/topup.module';
import { ChatModule } from './chat/chat.module';
import { ContactModule } from './contact/contact.module';
import { AboutModule } from './about/about.module';
import { DistanceRateModule } from './distance-rate/distance-rate.module';
import { H3PolygonModule } from './h3Polygon/h3Polygon.module';
import { ScheduleModule } from '@nestjs/schedule';
import { SchedulerModule } from './scheduler/scheduler.module';
import { AwsS3Module } from './aws-s3/aws-s3.module';
import { RoleModule } from './adminRolePermission/role/role.module';
import { PermissionModule } from './adminRolePermission/permission/permission.module';
import { RequestLoggingModule } from './common/request-logging.module';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '../public'), // Path to the public folder
      serveRoot: '/public/', // URL path to access the public folder
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({ isGlobal: true }),
    AwsS3Module,
    // MongooseModule.forRootAsync({
    //   useFactory: async (configService: ConfigService) => ({
    //     uri: configService.get<string>('DB_URL'),
    //     useNewUrlParser: true,
    //     useUnifiedTopology: true,
    //     serverSelectionTimeoutMS: 30000, //
    //   }),
    //   inject: [ConfigService],
    // }),
    MongooseModule.forRootAsync({
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('DB_URL'),
        serverSelectionTimeoutMS: 30000,
      }),
      inject: [ConfigService],
    }),

    MongooseModule.forFeature([
      { name: Customer.name, schema: CustomerSchema },
      { name: Rider.name, schema: RiderSchema },
      // { name: Vendor.name, schema: VendorSchema },
      // { name: Admin.name, schema: AdminSchema },
      { name: Test.name, schema: TestSchema },
      { name: Chat.name, schema: ChatSchema },
    ]),

    AuthModule,
    CustomerModule,
    OfferModule,
    OrderModule,
    RidersModule,
    VendorModule,
    FoodItemModule,
    TestModule,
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
    ManuGroupModule,
    RestaurantModule,
    DishCategoryModule,
    DishItemsModule,
    VendorRequestsModule,
    AdminModule,
    FoodItemModule,
    MenuFoodItemModule,
    CartModule,
    AddonModule,
    DishesModule,
    FoodOrderModule,
    CuisineModule,
    ReviewModule,
    PaymentModule,
    GiftcardModule,
    WalletModule,
    TopupModule,
    ChatModule,
    ContactModule,
    AboutModule,
    DistanceRateModule,
    H3PolygonModule,
    RoleModule,
    PermissionModule,
    SchedulerModule,
    RequestLoggingModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    EmailService,
    JwtService,
    LocationGateway,
    ChatGateway,
  ],
})
export class AppModule implements OnModuleInit {
  constructor() {}

  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(AuthMiddleware)
      .forRoutes(
        { path: 'riders/info/:id', method: RequestMethod.ALL },
        { path: 'riders/documents/:id', method: RequestMethod.POST },
        { path: 'customers/info/:id', method: RequestMethod.ALL },
      );
  }

  async onModuleInit() {
    //   try {
    //     // Attempt a Mongoose connection check here if needed, for example:
    //     const connectionStatus = await MongooseModule.isConnected();
    //     if (connectionStatus) {
    //       logger.info('Database connection established successfully');
    //     } else {
    //       logger.error('Database connection is not initialized');
    //       process.exit(1);
    //     }
    //   } catch (error) {
    //     logger.error('Error checking database connection', error.stack, error);
    //     process.exit(1);
    //   }
  }
}
