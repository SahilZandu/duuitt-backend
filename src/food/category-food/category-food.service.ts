import { Injectable } from '@nestjs/common';
import { CreateCategoryFoodDto } from './dto/create-category-food.dto';
import { UpdateCategoryFoodDto } from './dto/update-category-food.dto';
import { InjectModel } from '@nestjs/mongoose';
import {CategoryFood} from "./entities/category-food.entity"
import mongoose,{Model} from "mongoose"
@Injectable()
export class CategoryFoodService {
   constructor(@InjectModel('CategoryFood') private readonly categoryFoodModel:Model<CategoryFood>){

   }
  async create(createCategoryFoodDto: CreateCategoryFoodDto) {
   
//    createCategoryFoodDto.category_id
   let data=new  this.categoryFoodModel({...createCategoryFoodDto})
    return  await data.save()
  }

  findAll() {
    return `This action returns all categoryFood`;
  }

  findOne(id: number) {
    return `This action returns a #${id} categoryFood`;
  }

  update(id: number, updateCategoryFoodDto: UpdateCategoryFoodDto) {
    return `This action updates a #${id} categoryFood`;
  }

  remove(id: number) {
    return `This action removes a #${id} categoryFood`;
  }
}
