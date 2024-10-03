import { Module,forwardRef } from '@nestjs/common';
import { ParcelService } from './parcel.service';
import { OrderController } from './order.controller';
import { ParcelSchema } from './schema/parcel.schema';
import { Customer } from '../customer/schemas/customer.schema';
import { MongooseModule } from '@nestjs/mongoose';
import {RidersModule} from "../riders/riders.module"
import { AppReviewService } from './app.service';
import { FoodService} from './food.service';
import {AppReviewSchema} from "./schema/app.schema"

@Module({
  controllers: [OrderController],
  providers: [ParcelService, AppReviewService, FoodService],
  imports: [
    forwardRef(() => RidersModule),
    MongooseModule.forFeature([
      { name: 'Parcel', schema: ParcelSchema },
      { name: 'Customer', schema: Customer },
      {name:"App",schema:AppReviewSchema}
    ]),
  ],
})
export class ParcelModule {}
