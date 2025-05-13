import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminSchema, Admin } from './entities/admin.entity';
import { Rider, RiderSchema } from 'src/riders/entities/rider.schema';
import { Customer, CustomerSchema } from 'src/customer/schemas/customer.schema';
import { Order, OrderSchema } from 'src/order/schema/order.schema';
import { Payment, PaymentSchema } from 'src/payment/schemas/payment.schema';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Admin.name, schema: AdminSchema },
      { name: Rider.name, schema: RiderSchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Order.name, schema: OrderSchema },
      { name: Payment.name, schema: PaymentSchema },
    ]),
    AuthModule,
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
