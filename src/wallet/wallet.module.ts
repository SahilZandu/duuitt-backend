import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';
import { Wallet, WalletSchema } from './entities/wallet.schema';
import { PaymentModule } from 'src/payment/payment.module';
import { OrderModule } from 'src/order/order.module';
import { Contact, ContactSchema } from 'src/contact/entities/contact.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Wallet.name, schema: WalletSchema },
      { name: Contact.name, schema: ContactSchema },
    ]),
    PaymentModule,
    forwardRef(() => OrderModule),
  ],
  controllers: [WalletController],
  providers: [WalletService],
  exports: [WalletService, MongooseModule],
})
export class WalletModule {}
