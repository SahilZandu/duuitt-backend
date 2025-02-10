import { Injectable } from '@nestjs/common';
import { CreateFoodOrderDto } from './dto/create-food-order.dto';
import { UpdateFoodOrderDto } from './dto/update-food-order.dto';
import { _500_error, getObjectId } from 'src/common/utilities/500';
import { FoodOrder } from './entities/food-order.entity';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
@Injectable()
export class FoodOrderService {
  constructor(@InjectModel('FoodOrder') private readonly foodOrderModel:Model<FoodOrder> ){}
  async create(createFoodOrderDto: CreateFoodOrderDto,customer_id) {
    const session=await this.foodOrderModel.db.startSession();
    session.startTransaction();
    createFoodOrderDto.customer_id=getObjectId(customer_id)
    createFoodOrderDto.restaurant_id=getObjectId(createFoodOrderDto.restaurant_id)
    createFoodOrderDto.cart_items.forEach((data,index)=>{
         data.food_item_id=getObjectId(data.food_item_id)
         if(data.varient_id){
          data.varient_id=getObjectId(data.varient_id)
         }


    })
    try{
       
       await session.commitTransaction();
       session.endSession();
       let data=new  this.foodOrderModel({...createFoodOrderDto})
       return await data.save();
      }
    catch(err){
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }

  async findAll() {
    const session=await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try{

       await session.commitTransaction();
       session.endSession();
    }
    catch(err){
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }

  }

  async findOne(id: number) {
    const session=await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try{

       await session.commitTransaction();
       session.endSession();
    }
    catch(err){
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }

  }

  async  update(id: number, updateFoodOrderDto: UpdateFoodOrderDto) {
    const session=await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try{

       await session.commitTransaction();
       session.endSession();
    }
    catch(err){
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }

  }

  async  remove(id: number) {
    const session=await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try{

       await session.commitTransaction();
       session.endSession();
    }
    catch(err){
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }

}
 async RepeatOrderList(customer_id){
  const session=await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try{
       await session.commitTransaction();
       session.endSession();
      return await this.foodOrderModel.aggregate([
        {$match:{"customer_id":getObjectId(customer_id)}},
        {
          $lookup:{
            "from":"dish_item",
            "localField":"_id",
            "foreignField":"food_item_id",
            "as":"food_item"
          }

        }
      ])

    }
    catch(err){
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
 }
}
