import { Module } from '@nestjs/common';
import { ParcelOrdersService } from './parcel-orders.service';
import { ParcelOrdersController } from './parcel-orders.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParcelOrderSchema } from './schemas/parcel-order.schema';
import { MongooseModule } from '@nestjs/mongoose';
@Module({
  controllers: [ParcelOrdersController],
  providers: [ParcelOrdersService],
  imports: [MongooseModule.forFeature([{name:"ParcelOrder",schema:ParcelOrderSchema}])],
})
export class ParcelOrdersModule {}
