import { Injectable } from '@nestjs/common';
import { CreateMenuGroupDto } from './dto/create-menu-group.dto';
import { UpdateMenuGroupDto } from './dto/update-menu-group.dto';
import {InjectModel} from "@nestjs/mongoose"
import mongoose,{ Model } from 'mongoose';
import {MenuGroup} from "./entities/menu-group.entity"
@Injectable()
export class MenuGroupService {
   constructor(@InjectModel('MenuGroup') private readonly menugroupModel:Model<MenuGroup>){

   }
  async create(createMenuGroupDto: CreateMenuGroupDto,restaurant_id) {
    createMenuGroupDto.restaurant_id=new mongoose.Types.ObjectId(restaurant_id);
    let data=new this.menugroupModel({...createMenuGroupDto});
     return await data.save()
    return 'This action adds a new menuGroup';
  }

  findAll() {
    return `This action returns all menuGroup`;
  }

  async findOne(id,restaurant_id) {
    return  await this.menugroupModel.findOne({
      "_id":new mongoose.Types.ObjectId(id),
      "restaurant_id":new mongoose.Types.ObjectId(restaurant_id)
     })
  }

  async update( updateMenuGroupDto,restaurant_id) {
    return await this.menugroupModel.findOneAndUpdate(
      {"_id":new mongoose.Types.ObjectId(updateMenuGroupDto.menu_group_id),
        "_restaurant_id":new mongoose.Types.ObjectId(restaurant_id)
      },
      {$set:{...updateMenuGroupDto}},
      {$new:true}
      )
  }

  async remove(id,restaurant_id) {
    return this.menugroupModel.findOneAndDelete({
      "_id":new mongoose.Types.ObjectId(id),
      "restaurant_id":new mongoose.Types.ObjectId(restaurant_id)
    }).exec();
  }
}
