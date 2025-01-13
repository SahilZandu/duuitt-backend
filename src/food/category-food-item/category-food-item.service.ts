import { Injectable } from '@nestjs/common';
import { CreateCategoryFoodDto } from './dto/create-category-food-item.dto';
import { UpdateCategoryFoodDto } from './dto/update-category-food-item.dto';
import { InjectModel } from '@nestjs/mongoose';
import {CategoryFood} from "./entities/category-food-item.entity"
import mongoose,{Model} from "mongoose"
import { getObjectId } from 'src/common/utilities/500';

@Injectable()
export class CategoryFoodService {
   constructor(@InjectModel('CategoryFood') 
   private readonly categoryFoodModel:Model<CategoryFood>){

   }
  async create(createCategoryFoodDto: CreateCategoryFoodDto) {
   
   createCategoryFoodDto.restaurant_id=getObjectId(createCategoryFoodDto.restaurant_id)
   createCategoryFoodDto.category_id=getObjectId(createCategoryFoodDto.category_id)
   let f_items=[]; 
   
   if(createCategoryFoodDto.food_item_id.length>0){
    for(let i=0;i<createCategoryFoodDto.food_item_id.length;i++){
      f_items.push(getObjectId(createCategoryFoodDto.food_item_id[i]._id.toString()))
    } 
  }
   
    createCategoryFoodDto.food_item_id=f_items
  return  await  this.categoryFoodModel.findOneAndUpdate({
      "restaurant_id": createCategoryFoodDto.restaurant_id,
      "category_id": createCategoryFoodDto.category_id
    },{
      ...createCategoryFoodDto
    },{
      new:true,
      upsert:true
    })

  }

  async findAll(restaurant_id) {
  }

  async findOne(restaurant_id,category_id) {
    return await this.categoryFoodModel.aggregate([
      {
        $match:{
          "restaurant_id":getObjectId(restaurant_id),
          "category_id":getObjectId(category_id)
        }
      },{
        $lookup:{
          "from":"fooditems",
          "localField":"food_item_id",
          "foreignField":"_id",
          "as":"fooditems"
        }
      }
    ]).exec()

  }

  async update(updateCategoryFoodDto: UpdateCategoryFoodDto) {

  }

  async remove(restaurant_id,category_id,food_item_id) {
    
 
   await this.categoryFoodModel.updateOne(
      { category_id: getObjectId(category_id),
        "restaurant_id":getObjectId(restaurant_id)
       }, // Match the document by _id
      {
        $pull: {
          food_item_id: getObjectId(food_item_id) // Replace with the actual ID you want to remove
        }
      },
      {
        new: true // Return the updated document
      }
    );
    return this.categoryFoodModel.findOne(
      { category_id: getObjectId(category_id),
        "restaurant_id":getObjectId(restaurant_id)
       }).exec()
  }
  async addExtraAssets(){

  }
}
