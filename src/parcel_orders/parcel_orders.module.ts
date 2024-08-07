import { Module } from '@nestjs/common';
import { ParcelOrdersService } from './parcel_orders.service';
import { ParcelOrdersController } from './parcel_orders.controller';

@Module({
  controllers: [ParcelOrdersController],
  providers: [ParcelOrdersService],
})
export class ParcelOrdersModule {}
