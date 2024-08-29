import { Injectable } from '@nestjs/common';
import { ObjectId } from 'mongodb';
import { ParcelOrder,ParcelOrderModel,ParcelOrderSchema } from './schemas/parcel-order.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose,{ Model } from 'mongoose';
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
      };
      return await new this.parcelOrder(obj).save();
    } catch (error) {
      console.log(error);
    }
  }
  findAll() {
    return `This action returns all parcelOrders`;
  }
  findOne(id: number) {
    return `This action returns a #${id} parcelOrder`;
  }

  async update(id: string, updateParcelOrderDto: any) {
    // const parcel = await this.parcelOrderRepositiory.preload({
    //   _id: new ObjectId(id),
    //   ...updateParcelOrderDto,
    // });
    // await this.parcelOrderRepositiory.save(parcel);
    //return parcel;
  }
  remove(id: number) {
    return `This action removes a #${id} parcelOrder`;
  }
  async cancelOrder(cancelParcelOrderDto: any, request) {
    try{
       console.log("canceling order request payload", request.user);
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
  async RateToRider(ratingToRiderDto:any,request:any){
   return  await this.parcelOrder.findOneAndUpdate(
    {
    "_id":new mongoose.Types.ObjectId(request.user.id),
   rating_to_rider:{$exists:false}
   },
  { $set:{...ratingToRiderDto}},{new:true});
    
}
  
}
