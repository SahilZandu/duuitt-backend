import { Module } from '@nestjs/common';
import { MenuGroupService } from './menu-group.service';
import { MenuGroupController } from './menu-group.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { MenuGroupSchema ,MenuGroup} from './entities/menu-group.entity';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MenuGroup.name, schema: MenuGroupSchema },

  ]),
],
  controllers: [MenuGroupController],
  providers: [MenuGroupService],
})
export class ManuGroupModule {}
