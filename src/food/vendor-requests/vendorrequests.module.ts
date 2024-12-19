import { Module } from '@nestjs/common';
import { VendorRequestService } from './vendor-requests.service';
import { RequestsController } from './vendor-requests.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { VendorRequest,VendorRequestSchema } from './entities/vendorrequest.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      {name:VendorRequest.name,schema:VendorRequestSchema}

  ])],
  controllers: [RequestsController],
  providers: [VendorRequestService],
})
export class VendorRequestsModule {}
