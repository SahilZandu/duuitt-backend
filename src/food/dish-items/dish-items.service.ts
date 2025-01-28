import { Injectable } from '@nestjs/common';
import { CreateDishItemDto } from './dto/create-dish-item.dto';
import { UpdateDishItemDto } from './dto/update-dish-item.dto';
import { InjectModel } from '@nestjs/mongoose';
import {DishItem} from "./entities/dish-item.entity";
import mongoose,{ Model } from 'mongoose';
import { getObjectId } from 'src/common/utilities/500';
import { FoodItem } from '../food-item/entities/food-item.entity';
@Injectable()
export class DishItemsService {
  constructor(@InjectModel('DishItem') private readonly menuItemModel:Model<DishItem>,
  @InjectModel(FoodItem.name) 
   private readonly fooditemModel:Model<FoodItem>
){
  
  }
  async create(createDishItemDto: CreateDishItemDto) {
    createDishItemDto.restaurant_id=getObjectId(createDishItemDto.restaurant_id);
    createDishItemDto.dish_category_id=getObjectId(createDishItemDto.dish_category_id);
    let data=new this.menuItemModel({...createDishItemDto})
    return await data.save()
  }

  async findAll(vendor_id) {
     return await this.menuItemModel.find({
      "restaurant_id":getObjectId(vendor_id)
     }).exec()
  }

  findOne(id: number) {
    return `This action returns a #${id} menuItem`;
  }

  async update(data) {
    return  await  this.menuItemModel.findOneAndUpdate({
        "_id": getObjectId(data.dish_item_id),
        "restaurant_id":getObjectId(data.restaurant_id),
       
      },{
          $set: {...data}
        },{
          new:true
        })
  }

  async remove(id,restaurant_id) {
   let data=await this.menuItemModel.findOneAndDelete({
      "_id":getObjectId(id),
      "restaurant_id":getObjectId(restaurant_id)
    }).exec();
   await this.fooditemModel.updateMany({
    "restaurant_id":getObjectId(restaurant_id),
    "dish_type_id":getObjectId(id)
   },{
     $set:{"dish_type_id":null}
   })
  return data

  }
}
