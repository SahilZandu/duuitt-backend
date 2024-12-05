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
  async create(createMenuGroupDto: CreateMenuGroupDto) {
    createMenuGroupDto.restaurant_id=new mongoose.Types.ObjectId(createMenuGroupDto.restaurant_id);
    let data=new this.menugroupModel({...createMenuGroupDto});
     return await data.save()
    return 'This action adds a new menuGroup';
  }

  findAll() {
    return `This action returns all menuGroup`;
  }

  findOne(id: number) {
    return `This action returns a #${id} menuGroup`;
  }

  update(id: number, updateMenuGroupDto: UpdateMenuGroupDto) {
    return `This action updates a #${id} menuGroup`;
  }

  remove(id: number) {
    return `This action removes a #${id} menuGroup`;
  }
}
