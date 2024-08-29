import { Injectable } from '@nestjs/common';
import { UpdateParcelDto } from './dto/update-parcel.dto';
import { Parcel } from './schema/parcel.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import {ObjectId} from "mongodb"
@Injectable()
export class ParcelService {
  constructor(
  @InjectModel('Parcel') private readonly Parcel:Model<Parcel>
  ) {}
  async create(createParcelDto: any, request: any) {
    try {
        let data=await  new this.Parcel({...createParcelDto,"customer_id":request.user.id}).save()
       return await data;
    } catch (error) {
      console.log(error);
    }
  }

  findAll() {
    return `This action returns all parcel`;
  }

  // findOne(id: number) {
  //   return `This action returns a #${id} parcel`;
  // }

  update(id: number, updateParcelDto: UpdateParcelDto) {
    return `This action updates a #${id} parcel`;
  }

  remove(id: number) {
    return `This action removes a #${id} parcel`;
  }
  async detail(id,request){
    return await this.Parcel.aggregate([{$match: 
      { _id:new mongoose.Types.ObjectId(id),customer_id:new mongoose.Types.ObjectId(request.user.id)}},
      {
        $lookup:{"from":"parcelorders","localField":'_id',"foreignField":'parcel_id',"as":'relatedOrders'}
      }]).exec();
     
  }
  async ParcelsOfCustomer(request){
    return await this.Parcel.aggregate([
      {$match:{"customer_id":new mongoose.Types.ObjectId(request.user.id)}},
      {
        $lookup:{'from':"parcelorders","localField":"customer_id","foreignField":"customer_id","as":"parcelOrders"}
      }
    ]).exec();
  }
  

}
