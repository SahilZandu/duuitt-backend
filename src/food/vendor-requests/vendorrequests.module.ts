import { Module } from '@nestjs/common';
import { VendorRequestService } from './vendor-requests.service';
import { RequestsController } from './vendor-requests.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { VendorRequest,VendorRequestSchema } from './entities/vendorrequest.entity';
import { Vendor, VendorSchema } from '../vendor/entities/vendor.schema';
@Module({
  imports: [
    MongooseModule.forFeature([
      {name:VendorRequest.name,schema:VendorRequestSchema},
      {name:Vendor.name,schema:VendorSchema}

  ])],
  controllers: [RequestsController],
  providers: [VendorRequestService],
})
export class VendorRequestsModule {}
