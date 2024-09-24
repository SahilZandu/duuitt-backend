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
import {ThrottlerModule ,ThrottlerGuard} from '@nestjs/throttler';
import { logger } from './logger.config';
import { EmailService } from './common/utilities/send_emails';
import { ParcelModule } from './parcel/parcel.module';
import { ParcelOrdersModule } from './parcel-orders/parcel-orders.module';
import { RidersModule } from './riders/riders.module';
import { AuthMiddleware } from './auth-middleware/auth-middleware.middleware';
import { ResponseInterceptor } from './common/interceptors/reponse.interceptor';
import { JwtService } from '@nestjs/jwt';
import { Customer, CustomerSchema } from './customer/schemas/customer.schema';
import { ParcelSchema, Parcel } from './parcel/schema/parcel.schema';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import {
  ParcelOrder,
  ParcelOrderSchema,
} from './parcel-orders/schemas/parcel-order.schema';
import { Rider, RiderSchema } from './riders/entities/rider.schema';
import { TestModule } from './test/test.module';
@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '../public'), // Path to the public folder
      serveRoot: '/public/', // URL path to access the public folder
    }),
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 20,
    }]),
    ConfigModule.forRoot({ isGlobal: true }),
     MongooseModule.forRootAsync({
       useFactory: async (configService: ConfigService) => ({
         uri: configService.get<string>('DB_URL'),
         useNewUrlParser: true,
         useUnifiedTopology: true,
         serverSelectionTimeoutMS: 30000, //
       }),
       inject: [ConfigService],
     }),
     MongooseModule.forFeature([
       { name: Customer.name, schema: CustomerSchema },
       { name: 'Parcel', schema: ParcelSchema },
       { name: ParcelOrder.name, schema: ParcelOrderSchema },
       { name: Rider.name, schema: RiderSchema },
     ]),
    AuthModule,
    CustomerModule,
    ParcelModule,
    ParcelOrdersModule,
    RidersModule,
    TestModule,
    
  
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
      provide:APP_GUARD,
      useClass:ThrottlerGuard
    },
    EmailService,
    JwtService,
  ],
})
export class AppModule implements OnModuleInit {
  constructor() { }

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
