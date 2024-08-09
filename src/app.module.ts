// src/app.module.ts
import { Module, OnModuleInit } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { CustomerModule } from './customer/customer.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSource } from 'typeorm'; // Import DataSource
import { Customer } from './customer/entities/customer.entity';
import { Parcel } from './parcel/entities/parcel.entity';
import { ParcelOrder } from './parcel-orders/entities/parcel-order.entity';
import { ResponseInterceptor } from './common/interceptors/reponse.interceptor';
import { InjectDataSource } from '@nestjs/typeorm';
import { logger } from './logger.config';
import { EmailService } from './common/utilities/send_emails';
import { ParcelModule } from './parcel/parcel.module';
import { ParcelOrdersModule } from './parcel-orders/parcel-orders.module';
import { Rider } from './riders/entities/rider.entity';
import { RidersModule } from './riders/riders.module';
import { DocumentsModule } from './documents/documents.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: async (
        configService: ConfigService,
      ): Promise<TypeOrmModuleOptions> => ({
        type: 'mongodb',
        url: configService.get<string>('DB_URL'),
        useUnifiedTopology: true,
        entities: [Customer, Parcel, Rider,ParcelOrder],
        synchronize: true,
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    CustomerModule,
    ParcelModule,
    ParcelOrdersModule,
    RidersModule,
    DocumentsModule,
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
  ],
})
export class AppModule implements OnModuleInit {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource, // Inject the existing DataSource
  ) {}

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
