import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RidersService } from './riders.service';
import { RidersController } from './riders.controller';
import { Rider, RiderSchema } from './entities/rider.schema';
import { EmailService } from 'src/common/utilities/send_emails';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Rider.name, schema: RiderSchema }]),
  ],
  controllers: [RidersController],
  providers: [RidersService, EmailService],
})
export class RidersModule {}
