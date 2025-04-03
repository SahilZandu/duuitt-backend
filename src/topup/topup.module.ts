import { Module } from '@nestjs/common';
import { TopupController } from './topup.controller';
import { TopupService } from './topup.service';
import { MongooseModule } from '@nestjs/mongoose';
import { TopUp, TopUpSchema } from './schemas/topup.schema';
import { RiderTopUp, RiderTopUpSchema } from './schemas/rider-topup.schema';
import { PaymentModule } from 'src/payment/payment.module';

@Module({
  imports: [MongooseModule.forFeature([
    {name: TopUp.name, schema: TopUpSchema},
    {name: RiderTopUp.name, schema: RiderTopUpSchema}
  ]),
  PaymentModule,
],
  controllers: [TopupController],
  providers: [TopupService],
  exports: [TopupService],
})
export class TopupModule {}
