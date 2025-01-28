import { Injectable } from '@nestjs/common';
import { CreateCategoryFoodDto } from './dto/create-category-food-item.dto';
import { UpdateCategoryFoodDto } from './dto/update-category-food-item.dto';
import { InjectModel } from '@nestjs/mongoose';
import {MenuFoodItem} from "./entities/menu-food-item.entity"
import mongoose,{Model} from "mongoose"
import { getObjectId } from 'src/common/utilities/500';

@Injectable()
export class ManuFoodItemService {
   constructor(@InjectModel('MenuFoodItem') 
   private readonly menuFoodItemModel:Model<MenuFoodItem>){

   }
  async create(createCategoryFoodDto: CreateCategoryFoodDto) {
   
   createCategoryFoodDto.restaurant_id=getObjectId(createCategoryFoodDto.restaurant_id)
   createCategoryFoodDto.category_id=getObjectId(createCategoryFoodDto.category_id)
   let f_items=[]; 
   
   if(createCategoryFoodDto.dish_item_id.length>0){
    for(let i=0;i<createCategoryFoodDto.dish_item_id.length;i++){
      f_items.push(getObjectId(createCategoryFoodDto.dish_item_id[i]))
    } 
  }
   
    createCategoryFoodDto.dish_item_id=f_items
  return  await  this.menuFoodItemModel.findOneAndUpdate({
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
    return await this.menuFoodItemModel.aggregate([
      {
        $match:{
          "restaurant_id":getObjectId(restaurant_id),
          "category_id":getObjectId(category_id)
        }
      },{
        $lookup:{
          "from":"dish-item",
          "localField":"dish_item_id",
          "foreignField":"_id",
          "as":"fooditems"
        }
      }
    ]).exec()

  }

  async update(updateCategoryFoodDto: UpdateCategoryFoodDto) {

  }

  async remove(restaurant_id,category_id,food_item_id) {
    
 
   await this.menuFoodItemModel.updateOne(
      { category_id: getObjectId(category_id),
        "restaurant_id":getObjectId(restaurant_id)
       }, // Match the document by _id
      {
        $pull: {
          dish_item_id: getObjectId(food_item_id) // Replace with the actual ID you want to remove
        }
      },
      {
        new: true // Return the updated document
      }
    );
    return this.menuFoodItemModel.findOne(
      { category_id: getObjectId(category_id),
        "restaurant_id":getObjectId(restaurant_id)
       }).exec()
  }

}
