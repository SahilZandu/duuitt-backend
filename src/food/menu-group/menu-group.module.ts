import { Module } from '@nestjs/common';
import { MenuGroupService } from './menu-group.service';
import { DishCategoryController } from './dish-category.controller';
import { MenuGroupSchema ,MenuGroup} from './entities/menu-group.entity';
import { MongooseModule } from '@nestjs/mongoose';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MenuGroup.name, schema: MenuGroupSchema },

  ])
],  
  controllers: [DishCategoryController],
  providers: [MenuGroupService],
})
export class MenuGroupModule {}
