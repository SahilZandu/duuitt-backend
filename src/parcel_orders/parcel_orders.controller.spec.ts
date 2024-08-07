import { Test, TestingModule } from '@nestjs/testing';
import { ParcelOrdersController } from './parcel_orders.controller';
import { ParcelOrdersService } from './parcel_orders.service';

describe('ParcelOrdersController', () => {
  let controller: ParcelOrdersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ParcelOrdersController],
      providers: [ParcelOrdersService],
    }).compile();

    controller = module.get<ParcelOrdersController>(ParcelOrdersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
