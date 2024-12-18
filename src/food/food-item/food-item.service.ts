import { Injectable } from '@nestjs/common';
import { CreateFoodItemDto } from './dto/create-food-item.dto';
import { UpdateFoodItemDto } from './dto/update-food-item.dto';
import { InjectModel } from '@nestjs/mongoose';
import { FoodItem } from './entities/food-item.entity';
import mongoose,{Model} from "mongoose"
@Injectable()
export class FoodItemService {
   constructor(@InjectModel(FoodItem.name) 
   private readonly fooditemModel:Model<FoodItem>){

   }
  async create(createFoodItemDto: CreateFoodItemDto) {
     let data= await this.fooditemModel.findOne({
        "name":createFoodItemDto.name,
        "restaurant_id":new mongoose.Types.ObjectId(createFoodItemDto.restaurant_id)
      })
      if(data){
        return "ALREADY_EXIST";
      }
     let food= new this.fooditemModel({...createFoodItemDto})
    return  await food.save();
    }

  findAll() {
    return `This action returns all foodItem`;
  }

  findOne(id: number) {
    return `This action returns a #${id} foodItem`;
  }

  update(id: number, updateFoodItemDto: UpdateFoodItemDto) {
    return `This action updates a #${id} foodItem`;
  }

  async remove(body) {
    
    return await this.fooditemModel.findOneAndDelete({
      "_id":new mongoose.Types.ObjectId(body.food_item_id),
      "restaurant_id":new mongoose.Types.ObjectId(body.restaurant_id)
    })
  }
}
