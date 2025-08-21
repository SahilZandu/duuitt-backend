// src/distance-rate/distance-rate.module.ts

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  DistanceRate,
  DistanceRateSchema,
} from './schemas/distance-rate.schema';
import { DistanceRateController } from './distance-rate.controller';
import { DistanceRateService } from './distance-rate.service';
import { Contact, ContactSchema } from 'src/contact/entities/contact.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DistanceRate.name, schema: DistanceRateSchema },
      { name: Contact.name, schema: ContactSchema },
    ]),
  ],
  controllers: [DistanceRateController],
  providers: [DistanceRateService],
})
export class DistanceRateModule {}
