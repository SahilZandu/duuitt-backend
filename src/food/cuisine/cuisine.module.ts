import { Module } from '@nestjs/common';
import { CuisineService } from './cuisine.service';
import { CuisineController } from './cuisine.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Cuisine,CuisineSchema } from './entities/cuisine.entity';
@Module({
  imports:[
    MongooseModule.forFeature([
      { name: Cuisine.name, schema: CuisineSchema },
    ])

  ],
  controllers: [CuisineController],
  providers: [CuisineService],
})
export class CuisineModule {}
