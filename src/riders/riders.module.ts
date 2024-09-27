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
import { ParcelModule } from 'src/parcel/parcel.module';
import {Parcel} from "src/parcel/schema/parcel.schema"
@Module({
  imports: [
    
    MongooseModule.forFeature([{ name: Rider.name, schema: RiderSchema },
      { name: Customer.name, schema: CustomerSchema },
      {name:Parcel.name,schema:Parcel}
    
    ]),
    AuthModule,
    forwardRef(() => ParcelModule)
   
  ],
  controllers: [RidersController],
  providers: [RidersService,JwtService, CustomerService,EmailService,LocalStrategy,JwtStrategy,AuthService],
  exports: [RidersService],
})
export class RidersModule {}
