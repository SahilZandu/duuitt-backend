import { Injectable } from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from './entities/category.entity';
import { InjectModel } from '@nestjs/mongoose';
import mongoose,{Model} from "mongoose"
@Injectable()
export class CategoryService {
   constructor(@InjectModel('Category') private readonly categoryModel:Model<Category>){

   }
 async create(createCategoryDto: CreateCategoryDto) {
    let data=await this.categoryModel.findOne({
       $expr:{
        $eq: [
          { $replaceAll: { input: "$name", find: " ", replacement: "" } },
          createCategoryDto.name.replace(/\s+/g, '')
        ]
       }
    }).exec()
    if(data){
      return "ALREADY_EXIST"
    }
    let category=  new this.categoryModel({...createCategoryDto})
    category=await category.save();
    return category
  }

  findAll() {
    return `This action returns all category`;
  }

  findOne(id: number) {
    return `This action returns a #${id} category`;
  }

  update(id: number, updateCategoryDto: UpdateCategoryDto) {
    return `This action updates a #${id} category`;
  }

  remove(id: number) {
    return `This action removes a #${id} category`;
  }
}
