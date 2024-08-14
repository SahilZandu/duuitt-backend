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
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSource } from 'typeorm'; // Import DataSource
import { Customer } from './customer/entities/customer.entity';
import { Parcel } from './parcel/schemas/parcel.schema';
import { InjectDataSource } from '@nestjs/typeorm';
import { logger } from './logger.config';
import { EmailService } from './common/utilities/send_emails';
import { ParcelModule } from './parcel/parcel.module';
import { ParcelOrder } from './parcel-orders/schemas/parcel-order.schema';
import { ParcelOrdersModule } from './parcel-orders/parcel-orders.module';
import { Rider } from './riders/entities/rider.entity';
import { RidersModule } from './riders/riders.module';
import { AuthMiddleware } from './auth-middleware/auth-middleware.middleware';
import { ResponseInterceptor } from './common/interceptors/reponse.interceptor';
import { JwtService } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // TypeOrmModule.forRootAsync({
    //   useFactory: async (
    //     configService: ConfigService,
    //   ): Promise<TypeOrmModuleOptions> => ({
    //     type: 'mongodb',
    //     url: configService.get<string>('DB_URL'),
    //     useUnifiedTopology: true,
    //     entities: [Customer, Parcel, Rider, ParcelOrder],
    //     synchronize: true,
    //   }),
    //   inject: [ConfigService],
    // }),
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://localhost:27017/duuitt', {

    }),
    AuthModule,
    CustomerModule,
    ParcelModule,
    ParcelOrdersModule,
    RidersModule,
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
    EmailService,
    JwtService,
  ],
})
export class AppModule implements OnModuleInit {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource, // Inject the existing DataSource
  ) {}

  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(AuthMiddleware)
      .forRoutes(
        { path: 'riders/:id', method: RequestMethod.ALL },
        { path: 'riders/:id/documents', method: RequestMethod.POST },
        { path: 'customers/:id', method: RequestMethod.ALL },
      );
  }

  async onModuleInit() {
    try {
      // Check if the database connection is established
      if (this.dataSource.isInitialized) {
        logger.info('Database connection established successfully');
      } else {
        logger.error('Database connection is not initialized');
        process.exit(1);
      }
    } catch (error) {
      logger.error('Error checking database connection', error.stack, error);
      process.exit(1);
    }
  }
}
