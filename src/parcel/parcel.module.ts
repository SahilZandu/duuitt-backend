import { Module,forwardRef } from '@nestjs/common';
import { ParcelService } from './parcel.service';
import { ParcelController } from './parcel.controller';
import { ParcelSchema } from './schema/parcel.schema';
import { Customer } from '../customer/schemas/customer.schema';
import { MongooseModule } from '@nestjs/mongoose';
import {RidersModule} from "../riders/riders.module"
import { RiderService } from './rider.service';
import { FoodService} from './food.service';
import {AppReviewSchema} from "./schema/appreview.schema"
@Module({
  controllers: [ParcelController],
  providers: [ParcelService, RiderService, FoodService],
  imports: [
    forwardRef(() => RidersModule),
    MongooseModule.forFeature([
      { name: 'Parcel', schema: ParcelSchema },
      { name: 'Customer', schema: Customer },
     // {name:"AppReviewSchema",schema:AppReviewSchema}
    ]),
  ],
})
export class ParcelModule {}
