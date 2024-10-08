import { Module,forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RidersService } from './riders.service';
import { RidersController } from './riders.controller';
import { Rider, RiderSchema } from './entities/rider.schema';
import { EmailService } from 'src/common/utilities/send_emails';
import {AuthService} from "../auth/auth.service"
import { LocalStrategy } from '../auth/strategies/local.strategy';
import { JwtStrategy } from '../auth//strategies/jwt.strategy';
import { Customer, CustomerSchema } from 'src/customer/schemas/customer.schema';

import {AuthModule} from "../auth/auth.module"
import { JwtService } from '@nestjs/jwt';
import { CustomerService } from '../customer/customer.service';
import { OrderModule } from 'src/order/order.module';
import {Order} from "src/order/schema/order.schema"
import {VendorSchema,Vendor} from "src/food/vendor/entities/vendor.schema"
import { VendorService } from 'src/food/vendor/vendor.service';
import {RiderGateway} from "src/common/gateways/rider/rider.gateway"
@Module({
  imports: [
    
    MongooseModule.forFeature([{ name: Rider.name, schema: RiderSchema },
      { name: Customer.name, schema: CustomerSchema },
     { name: Vendor.name, schema: VendorSchema },
    
    ]),
    AuthModule,
    forwardRef(() => OrderModule)
   
  ],
  controllers: [RidersController],
  providers: [RiderGateway,VendorService,RidersService,JwtService, CustomerService,EmailService,LocalStrategy,JwtStrategy,AuthService],
  exports: [RidersService],
})
export class RidersModule {}
