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

  async findAll(body) {
    return await this.categoryModel.find({
      "restaurant_id":new mongoose.Types.ObjectId(body.restaurant_id),
    }).exec()
  }

  async findOne(body) {
    return await this.categoryModel.findOne({
      "restaurant_id":new mongoose.Types.ObjectId(body.restaurant_id),
      "_id":new mongoose.Types.ObjectId(body.category_id)
    }).exec()
  }

  async update(updateCategoryDto: UpdateCategoryDto) {
    let data=await this.categoryModel.findOne({
      $expr:{
        $and: [
          {
       $eq: [
         { $replaceAll: { input: "$name", find: " ", replacement: "" } },
         updateCategoryDto.name.replace(/\s+/g, '')
       ]
      },
      { $eq: ["$restaurant_id", new mongoose.Types.ObjectId(updateCategoryDto.restaurant_id)] }
    ]
      }
   }).exec()
   if(data){
     return "ALREADY_EXIST"
   }
   return await this.categoryModel.findOneAndUpdate({
    "restaurant_id":new mongoose.Types.ObjectId(updateCategoryDto.restaurant_id),
    "_id":new mongoose.Types.ObjectId(updateCategoryDto.restaurant_id)
   },{
    ...updateCategoryDto
   },{new:true});

  }
  async remove(body) {
    return await this.categoryModel.deleteOne({
      "restaurant_id":new mongoose.Types.ObjectId(body.restaurant_id),
      "_id":new mongoose.Types.ObjectId(body.category_id)
    }).exec()
  }
  async updateStatus(body){

   return  await this.categoryModel.findOneAndUpdate({
       "restaurant_id":new mongoose.Types.ObjectId(body.restaurant_id),
       "_id": new mongoose.Types.ObjectId(body.category_id)     
     },{
      "status":body.status
     },{
      new:true
     })
  }
}
