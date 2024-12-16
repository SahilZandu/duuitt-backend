import { Injectable } from '@nestjs/common';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { InjectModel } from '@nestjs/mongoose';
import {MenuItem} from "./entities/menu-item.entity";
import mongoose,{ Model } from 'mongoose';

@Injectable()
export class MenuItemsService {
  constructor(@InjectModel('MenuItem') private readonly menuItemModel:Model<MenuItem>){

  }
  async create(createMenuItemDto: CreateMenuItemDto) {
    createMenuItemDto.restaurant_id=new mongoose.Types.ObjectId(createMenuItemDto.restaurant_id);
    createMenuItemDto.food_item_id=new mongoose.Types.ObjectId(createMenuItemDto.food_item_id);
    createMenuItemDto.menu_group_id=new mongoose.Types.ObjectId(createMenuItemDto.menu_group_id);
    let data=new this.menuItemModel({...createMenuItemDto})
    return await data.save()
  }

  async findAll(vendor_id) {
     return await this.menuItemModel.find({
      "vendor_id":new mongoose.Types.ObjectId(vendor_id)
     }).exec()
  }

  findOne(id: number) {
    return `This action returns a #${id} menuItem`;
  }

  async update(data,vendor_id) {
    return  await  this.menuItemModel.findOneAndUpdate({
        "_id": new mongoose.Types.ObjectId(data.menu_item_id),
        "restaurant_id":new mongoose.Types.ObjectId(data.restaurant_id),
        "vendor_id":new mongoose.Types.ObjectId(vendor_id)   
      },{
        },{
          $set:{
            menu_group_id:new mongoose.Types.ObjectId(data.menu_group_id),
            food_item_id:new mongoose.Types.ObjectId(data.food_item_id),
            position:new mongoose.Types.ObjectId(data.position)
          }
        })
  }

  async remove(id,restaurant_id) {
    return this.menuItemModel.findOneAndDelete({
      "_id":new mongoose.Types.ObjectId(id),
      "restaurant_id":new mongoose.Types.ObjectId(restaurant_id)
    }).exec();
  }
}
