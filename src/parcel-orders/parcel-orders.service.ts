import { Injectable } from '@nestjs/common';
import { CreateParcelOrderDto } from './dto/create-parcel-order.dto';
import { UpdateParcelOrderDto } from './dto/update-parcel-order.dto';
import { CancelParcelOrderDto } from './dto/cancel-parcel-order.dto';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import {ParcelOrder} from "./entities/parcel-order.entity";
import {ObjectId} from "mongodb"
@Injectable()
export class ParcelOrdersService {
   constructor(@InjectRepository(ParcelOrder) 
  private readonly parcelOrderRepositiory:Repository<ParcelOrder>){}
  async create(createParcelOrderDto: CreateParcelOrderDto,request) {
    try{
     let obj={...createParcelOrderDto ,customer_id:request.user.id}
      let data = await this.parcelOrderRepositiory.save(obj);
       return data;    }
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
  async cancelOrder(cancelParcelOrderDto:CancelParcelOrderDto,request){
    return await this.parcelOrderRepositiory.update(
      {_id:new ObjectId(cancelParcelOrderDto.parcel_id),
      customer_id:new ObjectId(request.user.id)}
      ,{...cancelParcelOrderDto});
 }
  async orderDetail(id,request){
    try{
     let data =await  this.parcelOrderRepositiory.findOne({ where: { _id: new ObjectId(id),
      customer_id: new ObjectId(request.user.id)  }});
      console.log("parcel detail",data);
      return data;
    }
    catch(error){
    }
  }
}
