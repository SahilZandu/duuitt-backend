import { Test, TestingModule } from '@nestjs/testing';
import { ParcelOrdersService } from './parcel_orders.service';

describe('ParcelOrdersService', () => {
  let service: ParcelOrdersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ParcelOrdersService],
    }).compile();

    service = module.get<ParcelOrdersService>(ParcelOrdersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
