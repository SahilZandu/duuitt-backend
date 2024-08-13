import { Module } from '@nestjs/common';
import { ParcelService } from './parcel.service';
import { CustomerService } from '../customer/customer.service';
import { ParcelController } from './parcel.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from '../customer/entities/customer.entity';
import { Parcel } from './entities/parcel.entity';
import { EmailService } from 'src/common/utilities/send_emails';
@Module({
  controllers: [ParcelController],
  providers: [ParcelService, CustomerService, EmailService],
  imports: [TypeOrmModule.forFeature([Parcel, Customer])],
})
export class ParcelModule {}
