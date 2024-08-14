import { Module } from '@nestjs/common';
import { ParcelService } from './parcel.service';
import { CustomerService } from '../customer/customer.service';
import { ParcelController } from './parcel.controller';
import { ParcelSchema } from './schemas/parcel.schema';
import { Customer } from '../customer/schemas/customer.schema';
import { EmailService } from 'src/common/utilities/send_emails';
import { MongooseModule } from '@nestjs/mongoose';
@Module({
  controllers: [ParcelController],
  providers: [ParcelService, CustomerService, EmailService],
  imports: [
    MongooseModule.forFeature([
      { name: 'Parcel', schema: ParcelSchema },
      { name: 'Customer', schema: Customer },
    ]),
  ],
})
export class ParcelModule {}
