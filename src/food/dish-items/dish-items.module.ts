import { Module } from '@nestjs/common';
import { DishItemsService } from './dish-items.service';
import { DishItemsController } from './dish-items.controller';
import { DishItemSchema ,DishItem} from './entities/dish-item.entity';
import { MongooseModule } from '@nestjs/mongoose';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DishItem.name, schema: DishItemSchema },

  ])
],  
  controllers: [DishItemsController],
  providers: [DishItemsService],
})
export class DishItemsModule {}
