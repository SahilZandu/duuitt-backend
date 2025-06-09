import { Module } from '@nestjs/common';
import { MenuGroupService } from './menu-group.service';
import { MenuGroupController } from './menu-group.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { MenuGroupSchema, MenuGroup } from './entities/menu-group.entity';
import {
  MenuFoodItem,
  MenuFoodItemSchema,
} from '../menu-food-item/entities/menu-food-item.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MenuGroup.name, schema: MenuGroupSchema },
      { name: MenuFoodItem.name, schema: MenuFoodItemSchema },
    ]),
  ],
  controllers: [MenuGroupController],
  providers: [MenuGroupService],
})
export class ManuGroupModule {}
