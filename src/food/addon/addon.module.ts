import { Module } from '@nestjs/common';
import { AddonService } from './addon.service';
import { AddonController } from './addon.controller';
import { Addon,AddonSchema } from './entities/addon.entity';
import { MongooseModule } from '@nestjs/mongoose';
@Module({
  imports:[
    MongooseModule.forFeature([
      {name:Addon.name,schema:AddonSchema}
    ])
  ],
  controllers: [AddonController],
  providers: [AddonService],
})
export class AddonModule {}
