import { Module } from '@nestjs/common';
import { RequestsService } from './vendor-requests.service';
import { RequestsController } from './vendor-requests.controller';

@Module({
  controllers: [RequestsController],
  providers: [RequestsService],
})
export class VendorRequestsModule {}
