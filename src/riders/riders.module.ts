import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RidersService } from './riders.service';
import { RidersController } from './riders.controller';
import { Rider, RiderSchema } from './entities/rider.schema';
import { Customer, CustomerSchema } from 'src/customer/schemas/customer.schema';
import { AuthModule } from '../auth/auth.module';
import { VendorSchema, Vendor } from 'src/food/vendor/entities/vendor.schema';
import { AdminSchema, Admin } from 'src/admin/entities/admin.entity';
import { RiderRequest, RiderRequestSchema } from './entities/rider-request';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Customer.name, schema: CustomerSchema },
      { name: Rider.name, schema: RiderSchema },
      { name: Vendor.name, schema: VendorSchema },
      { name: Admin.name, schema: AdminSchema },
      { name: RiderRequest.name, schema: RiderRequestSchema },
    ]),
    AuthModule,
  ],
  controllers: [RidersController],
  providers: [RidersService],
  exports: [RidersService],
})
export class RidersModule {}
