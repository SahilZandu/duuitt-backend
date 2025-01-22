import { Injectable } from '@nestjs/common';
import { CreateDishCategoryDto } from './dto/create-dish-category.dto';
import { UpdateMenuGroupDto } from './dto/update-dish-category.dto';
import {InjectModel} from "@nestjs/mongoose"
import mongoose,{ Model } from 'mongoose';
import {DishCategory} from "./entities/dish-category.entity"
@Injectable()
export class DishCategoryService {
   constructor(@InjectModel('DishCategory') private readonly menugroupModel:Model<DishCategory>){

   }
  async create(createMenuGroupDto: CreateDishCategoryDto) {

    //let data=new this.menugroupModel({...createMenuGroupDto});
       
    let data = await this.menugroupModel.findOne({
      $expr: {
        $and: [
          {
            $eq: [
              { $replaceAll: { input: "$name", find: " ", replacement: "" } },
              createMenuGroupDto.name.replace(/\s+/g, '')
            ]
          },
          {
            $eq: ["$restaurant_id", createMenuGroupDto.restaurant_id]
          }
        ]
      }
    }).exec();
    
   if(data){
     return "ALREADY_EXIST"
   }
   let category=  new this.menugroupModel({...createMenuGroupDto})
   category=await category.save();
   return category
 }    

  async findAll(user_id) {
     return  await this.menugroupModel.find({
      "_id":new mongoose.Types.ObjectId(user_id)
     }).exec()
  }

  async findOne(id,restaurant_id) {
    return  await this.menugroupModel.findOne({
      "_id":new mongoose.Types.ObjectId(id),
      "restaurant_id":new mongoose.Types.ObjectId(restaurant_id)
     }).exec()
  }

  async update( updateMenuGroupDto:UpdateMenuGroupDto) {
    
    let data=await this.menugroupModel.findOne({
      $expr:{
        $and: [
          {
       $eq: [
        
         { $replaceAll: { input: "$name", find: " ", replacement: "" } },
         updateMenuGroupDto.name.replace(/\s+/g, '')
       ]
      },
     
      { $eq: ["$_id", new mongoose.Types.ObjectId(updateMenuGroupDto.dish_category_id)] },
      { $eq: ["$restaurant_id", updateMenuGroupDto.restaurant_id] },
    ]
      }
   }).exec()
   if(data){
     return "ALREADY_EXIST"
   }
    return await this.menugroupModel.findOneAndUpdate(
      {"_id":new mongoose.Types.ObjectId(updateMenuGroupDto.dish_category_id),
    
      "restaurant_id":updateMenuGroupDto.restaurant_id
      },
      {$set:{...updateMenuGroupDto}},
      {new:true}
      )
  }

  async remove(id,restaurant_id,user_id) {
    return this.menugroupModel.findOneAndDelete({
      "_id":new mongoose.Types.ObjectId(id),
      "restaurant_id":new mongoose.Types.ObjectId(restaurant_id),
    }).exec();
  }
}
