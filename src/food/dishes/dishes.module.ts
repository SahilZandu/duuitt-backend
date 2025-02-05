import { Module } from '@nestjs/common';
import { DishesService } from './dishes.service';
import { DishesController } from './dishes.controller';
import { DishSchema ,Dish} from './entities/dish.entity';
import { MongooseModule } from '@nestjs/mongoose'
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Dish.name, schema: DishSchema },

  ])
],  
  controllers: [DishesController],
  providers: [DishesService],
})
export class DishesModule {}
