import { Module } from '@nestjs/common';
import { DishTypeService } from './dish-type.service';
import { DishTypeController } from './dish-type.controller';

@Module({
  controllers: [DishTypeController],
  providers: [DishTypeService],
})
export class DishTypeModule {}
