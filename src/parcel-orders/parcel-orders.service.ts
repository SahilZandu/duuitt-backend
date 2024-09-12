import { Injectable } from '@nestjs/common';
import { ObjectId } from 'mongodb';
import { ParcelOrder,ParcelOrderModel,ParcelOrderSchema } from './schemas/parcel-order.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose,{ Model } from 'mongoose';
import { _500_error } from 'src/common/utilities/500';
const { v4: uuidv4 } = require('uuid');
@Injectable()
export class ParcelOrdersService {
  constructor(
    @InjectModel('ParcelOrder') private parcelOrder: Model<ParcelOrder>,
  ) {}
  async create(createParcelOrderDto: any, request) {
    try {
      let obj = {
        ...createParcelOrderDto,
        customer_id: request.user.id,
        status: 'pending',
        "tracking_id":uuidv4()
      };
      let data= await new this.parcelOrder(obj).save();
      if(!data){
         
      }
      return data;
    } catch (error) {
      console.log(error);
      return _500_error;
    }
  }
  findAll() {
    return `This action returns all parcelOrders`;
  }
  findOne(id: number) {
    return `This action returns a #${id} parcelOrder`;
  }
  async update(id: string, updateParcelOrderDto: any) {
    this.UpdateOrderStatus(id,updateParcelOrderDto.rider_id,updateParcelOrderDto.status);
  }
  remove(id: number) {
    return `This action removes a #${id} parcelOrder`;
  }
  async cancelOrder(cancelParcelOrderDto: any, request) {
    try{
      let data=await this.parcelOrder.findOneAndUpdate({
        "_id":new mongoose.Types.ObjectId(request.user.id)
       },
      {$set:{...cancelParcelOrderDto}},{ new: true }).exec();
      return data;
    }
    catch(e){
      console.log("error", e);
    }    
  }
  async RateToRider(ratingToRiderDto:any,customer_id){
   return  await this.parcelOrder.findOneAndUpdate(
    {
    "_id":new mongoose.Types.ObjectId(ratingToRiderDto._id),
    "customer_id":new mongoose.Types.ObjectId(customer_id),
    "rider_id":new mongoose.Types.ObjectId(ratingToRiderDto.rider_id),
   rating_to_rider:{$exists:false}
   },
  { $set:{...ratingToRiderDto}},{new:true});
    
}

async UpdateOrderStatus(id,rider_id,status){
 return await this.parcelOrder.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(id),
    "rider_id":new mongoose.Types.ObjectId(rider_id)
  },{
    $set:{ "status":status }
  })
  
 
}
  
}
