import { Module,forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';
import { Wallet, WalletSchema } from './entities/wallet.schema';
import { PaymentModule } from 'src/payment/payment.module';
import { OrderModule } from 'src/order/order.module';


@Module({
  imports: [MongooseModule.forFeature([{ name: Wallet.name, schema: WalletSchema }]),
  PaymentModule,
  forwardRef(() => OrderModule),
],
  controllers: [WalletController],
  providers: [WalletService],
  exports: [WalletService, MongooseModule],
})
export class WalletModule {}
