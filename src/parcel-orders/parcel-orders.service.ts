import { Injectable } from '@nestjs/common';
import { CreateParcelOrderDto } from './dto/create-parcel-order.dto';
import { UpdateParcelOrderDto } from './dto/update-parcel-order.dto';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import {ParcelOrder} from "./entities/parcel-order.entity";
import {ObjectId} from "typeorm"
@Injectable()
export class ParcelOrdersService {
   constructor(@InjectRepository(ParcelOrder) 
  private readonly parcelOrderRepositiory:Repository<ParcelOrder>){}
  async create(createParcelOrderDto: CreateParcelOrderDto,request) {
    try{
     let obj={...createParcelOrderDto ,customer_id:request.user.id}
       let data = await this.parcelOrderRepositiory.save(obj);
       return data;
    }
    catch(error){
      console.log(error);
    }

  }

  findAll() {
    return `This action returns all parcelOrders`;
  }

  findOne(id: number) {
    return `This action returns a #${id} parcelOrder`;
  }

  update(id: number, updateParcelOrderDto: UpdateParcelOrderDto) {
    return `This action updates a #${id} parcelOrder`;
  }

  remove(id: number) {
    return `This action removes a #${id} parcelOrder`;
  }
  async cancelOrder(id:ObjectId){
   
  }
  async orderDetail(id){
    try{

      let data =await  this.parcelOrderRepositiory.findOne({ where: { id: new ObjectId(id) } });
      return data;
    }
    catch(error){
    }

  }
}
