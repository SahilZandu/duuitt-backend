import { Module } from '@nestjs/common';
import { ParcelService } from './parcel.service';
import { ParcelController } from './parcel.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import {Customer} from "../customer/entities/customer.entity"
@Module({
  controllers: [ParcelController],
  providers: [ParcelService],
  imports:[ TypeOrmModule.forFeature([Customer])]
})
export class ParcelModule {}
