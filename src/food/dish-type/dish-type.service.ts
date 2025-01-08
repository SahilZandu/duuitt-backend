import { Injectable } from '@nestjs/common';
import { CreateDishTypeDto } from './dto/create-dish-type.dto';
import { UpdateDishTypeDto } from './dto/update-dish-type.dto';

@Injectable()
export class DishTypeService {
  create(createDishTypeDto: CreateDishTypeDto) {
    return 'This action adds a new dishType';
  }

  findAll() {
    return `This action returns all dishType`;
  }

  findOne(id: number) {
    return `This action returns a #${id} dishType`;
  }

  update(id: number, updateDishTypeDto: UpdateDishTypeDto) {
    return `This action updates a #${id} dishType`;
  }

  remove(id: number) {
    return `This action removes a #${id} dishType`;
  }
}
