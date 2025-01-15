import { Injectable } from '@nestjs/common';
import { CreateDishItemDto } from './dto/create-dish-item.dto';
import { UpdateDishItemDto } from './dto/update-dish-item.dto';
import { InjectModel } from '@nestjs/mongoose';
import {DishItem} from "./entities/dish-item.entity";
import mongoose,{ Model } from 'mongoose';
import { getObjectId } from 'src/common/utilities/500';
@Injectable()
export class DishItemsService {
  constructor(@InjectModel('DishItem') private readonly menuItemModel:Model<DishItem>){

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
        "_id": getObjectId(data.menu_item_id),
        "restaurant_id":getObjectId(data.restaurant_id),
       
      },{
         ...data
        },{
          new:true
        })
  }

  async remove(id,restaurant_id) {
    return this.menuItemModel.findOneAndDelete({
      "_id":getObjectId(id),
      "restaurant_id":getObjectId(restaurant_id)
    }).exec();
  }
}
