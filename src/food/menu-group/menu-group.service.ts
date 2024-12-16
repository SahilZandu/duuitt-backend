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
  async create(createMenuGroupDto: CreateMenuGroupDto,user_id) {

    createMenuGroupDto.vendor_id=new mongoose.Types.ObjectId(user_id)
    createMenuGroupDto.restaurant_id=new mongoose.Types.ObjectId(createMenuGroupDto.restaurant_id);
    //let data=new this.menugroupModel({...createMenuGroupDto});
       
     let data= await this.menugroupModel.findOneAndUpdate({
           name:createMenuGroupDto.name
        },{...createMenuGroupDto},{
          new:true,upsert:true
        })
        if (data && data.isNew) {
          return data
      } else {
          return 'ALREADY_EXIST'
      }
     //return await data.save()
     //return 'This action adds a new menuGroup';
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
     })
  }

  async update( updateMenuGroupDto:UpdateMenuGroupDto,user_id) {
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
