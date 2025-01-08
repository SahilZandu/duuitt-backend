import { Test, TestingModule } from '@nestjs/testing';
import { DishTypeController } from './dish-type.controller';
import { DishTypeService } from './dish-type.service';

describe('DishTypeController', () => {
  let controller: DishTypeController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DishTypeController],
      providers: [DishTypeService],
    }).compile();

    controller = module.get<DishTypeController>(DishTypeController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
