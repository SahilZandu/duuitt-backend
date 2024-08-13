import { Module } from '@nestjs/common';
import { ParcelOrdersService } from './parcel-orders.service';
import { ParcelOrdersController } from './parcel-orders.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParcelOrder } from './entities/parcel-order.entity';
@Module({
  controllers: [ParcelOrdersController],
  providers: [ParcelOrdersService],
  imports: [TypeOrmModule.forFeature([ParcelOrder])],
})
export class ParcelOrdersModule {}
