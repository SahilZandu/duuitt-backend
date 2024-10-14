import { Module,forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RidersService } from './riders.service';
import { RidersController } from './riders.controller';
import { Rider, RiderSchema } from './entities/rider.schema';
import { Customer, CustomerSchema } from 'src/customer/schemas/customer.schema';
import {AuthModule} from "../auth/auth.module"
import {VendorSchema,Vendor} from "src/food/vendor/entities/vendor.schema"
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Rider.name, schema: RiderSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Vendor.name, schema: VendorSchema },
    ]),
    AuthModule,
  ],
  controllers: [RidersController],
  providers: [RidersService],
  exports: [RidersService],
})
export class RidersModule {}
