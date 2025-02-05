import { Injectable } from '@nestjs/common';
import { CreateDishDto } from './dto/create-dish.dto';
import { UpdateDishDto } from './dto/update-dish.dto';
import {InjectModel} from "@nestjs/mongoose"
import mongoose,{ Model } from 'mongoose';
import {Dish} from './entities/dish.entity';
import { getObjectId } from 'src/common/utilities/500';
@Injectable()
export class DishesService {
  constructor(@InjectModel('Dish') private readonly dishModel:Model<Dish>){}
 async  create(createDishDto: CreateDishDto) {
    const session=await this.dishModel.db.startSession();   
    session.startTransaction();
    try{
      let data = await this.dishModel.findOne({
        $expr: {
          $and: [
            {
              $eq: [
                { $replaceAll: { input: "$name", find: " ", replacement: "" } },
                createDishDto.name.replace(/\s+/g, '')
              ]
            }
          ]
        }
      }).exec();
     if(data){
       return "ALREADY_EXIST"
     }
     let category=  new this.dishModel({...createDishDto})
     category=await category.save();
     await session.commitTransaction();
     session.endSession();
     return category
    }
    catch(err){
      console.log(err);
      await session.abortTransaction();
      session.endSession();

      //throw new Error('Something went wrong');
    }
  }

  async findAll() {

    const session=await this.dishModel.db.startSession();   
    session.startTransaction();
    try{
    return  await  this.dishModel.find({})
    }
    catch(err){
      console.log(err);
      await session.abortTransaction();
      session.endSession();
      throw new Error('Something went wrong');
    }
  }

  async findOne(id) {
    const session=await this.dishModel.db.startSession();   
    session.startTransaction();
    try{
      return  await  this.dishModel.find({
        "_id":getObjectId(id)
      })
      }
      catch(err){
        console.log(err);
        await session.abortTransaction();
        session.endSession();
        throw new Error('Something went wrong');
      }
  }

  async update(updateDishDto: UpdateDishDto) {
    const session=await this.dishModel.db.startSession(); 
    session.startTransaction();
    try{
      let data = await this.dishModel.findOne({
        $expr: {
          $and: [
            {
              $eq: [
                { $replaceAll: { input: "$name", find: " ", replacement: "" } },
                updateDishDto.name.replace(/\s+/g, '')
              ]
            },
            { $ne: ["$_id", getObjectId(updateDishDto.dish_id)] },
          ]
        }
      }).exec();
     if(data){
       return "ALREADY_EXIST"
     }
     console.log(updateDishDto);
     let d= this.dishModel.findOneAndUpdate({
      "_id":getObjectId(updateDishDto.dish_id)
     },{
      $set:{...updateDishDto}
     },{
      new:true
     }) 
     await session.commitTransaction();
     session.endSession();
     return d
     
    }
    catch(err){
      await session.abortTransaction();
      session.endSession();
      throw new Error('Something went wrong');
    }
  }

  async remove(id) {
    const session=await this.dishModel.db.startSession();   
    session.startTransaction();
    try{
      return  await  this.dishModel.findOneAndDelete({
        "_id":getObjectId(id)
      })
      }
      catch(err){
        await session.abortTransaction();
        session.endSession();
        throw new Error('Something went wrong');
      }
  }
}
