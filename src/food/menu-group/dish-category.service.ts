import { Injectable } from '@nestjs/common';
import { CreateMenuGroupDto } from './dto/create-menu-group.dto';
import { UpdateMenuGroupDto } from './dto/update-menu-group.dto';
import {InjectModel} from "@nestjs/mongoose"
import mongoose,{ Model } from 'mongoose';
import {DishCategory} from "./entities/dish-category.entity"
@Injectable()
export class DishCategoryService {
   constructor(@InjectModel('DishCategory') private readonly menugroupModel:Model<DishCategory>){

   }
  async create(createMenuGroupDto: CreateMenuGroupDto,user_id) {

    createMenuGroupDto.vendor_id=new mongoose.Types.ObjectId(user_id)
    createMenuGroupDto.restaurant_id=new mongoose.Types.ObjectId(createMenuGroupDto.restaurant_id);
    //let data=new this.menugroupModel({...createMenuGroupDto});
       
    let data=await this.menugroupModel.findOne({
      $expr:{
       $eq: [
         { $replaceAll: { input: "$name", find: " ", replacement: "" } },
         createMenuGroupDto.name.replace(/\s+/g, '')
       ]
      }
   }).exec()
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

  async update( updateMenuGroupDto:UpdateMenuGroupDto,user_id) {
    
    let data=await this.menugroupModel.findOne({
      $expr:{
        $and: [
          {
       $eq: [
         { $replaceAll: { input: "$name", find: " ", replacement: "" } },
         updateMenuGroupDto.name.replace(/\s+/g, '')
       ]
      },
      { $eq: ["$restaurant_id", new mongoose.Types.ObjectId(updateMenuGroupDto.restaurant_id)] },
      { $eq: ["$_id", new mongoose.Types.ObjectId(updateMenuGroupDto.menu_id)] },
      { $eq: ["$vendor_id", new mongoose.Types.ObjectId(user_id)] },
    ]
      }
   }).exec()
   if(data){
     return "ALREADY_EXIST"
   }
    return await this.menugroupModel.findOneAndUpdate(
      {"_id":new mongoose.Types.ObjectId(updateMenuGroupDto.menu_id),
      "restaurant_id":new mongoose.Types.ObjectId(updateMenuGroupDto.restaurant_id),
      "vendor_id":new mongoose.Types.ObjectId(user_id)
      },
      {$set:{...updateMenuGroupDto}},
      {new:true}
      )
  }

  async remove(id,restaurant_id,user_id) {
    return this.menugroupModel.findOneAndDelete({
      "_id":new mongoose.Types.ObjectId(id),
      "restaurant_id":new mongoose.Types.ObjectId(restaurant_id),
      "vendor_id":new mongoose.Types.ObjectId(user_id)
    }).exec();
  }
}
