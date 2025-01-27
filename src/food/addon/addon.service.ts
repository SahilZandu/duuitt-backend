import { Injectable } from '@nestjs/common';
import { CreateAddonDto } from './dto/create-addon.dto';
import { UpdateAddonDto } from './dto/update-addon.dto';
import {InjectModel} from "@nestjs/mongoose"
import { Addon,AddonSchema } from './entities/addon.entity';
import mongoose,{Model} from "mongoose"
@Injectable()
export class AddonService {
constructor(@InjectModel('Addon') private readonly addonModel:Model<Addon>){}

  async create(createAddonDto: CreateAddonDto) {
     
      let data=new this.addonModel(createAddonDto)
       return await data.save();
    }

 async  findAll() {
    return `This action returns all addon`;
  }

  findOne(id: number) {
    return `This action returns a #${id} addon`;
  }

  update(id: number, updateAddonDto: UpdateAddonDto) {
    return `This action updates a #${id} addon`;
  }

  remove(id: number) {
    return `This action removes a #${id} addon`;
  }
}
