import { Test, TestingModule } from '@nestjs/testing';
import { RiderGateway } from './rider.gateway';

describe('RiderGateway', () => {
  let gateway: RiderGateway;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RiderGateway],
    }).compile();

    gateway = module.get<RiderGateway>(RiderGateway);
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });
});
