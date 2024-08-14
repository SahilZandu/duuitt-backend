import { Module } from '@nestjs/common';
import { ParcelOrdersService } from './parcel-orders.service';
import { ParcelOrdersController } from './parcel-orders.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParcelOrder } from './schemas/parcel-order.schema';
@Module({
  controllers: [ParcelOrdersController],
  providers: [ParcelOrdersService],
  imports: [TypeOrmModule.forFeature([ParcelOrder])],
})
export class ParcelOrdersModule {}
