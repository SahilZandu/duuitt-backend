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
  $expr: {
    $and: [
      {
        $eq: [
          { $replaceAll: { input: "$name", find: " ", replacement: "" } },
          createFoodItemDto.name.replace(/\s+/g, '')
        ]
      },
      { $eq: ["$restaurant_id", new mongoose.Types.ObjectId(createFoodItemDto.restaurant_id)] },
      { $eq: ["$veg_nonveg", createFoodItemDto.veg_nonveg] }
    ]
  }
});
      if(data){
        return "ALREADY_EXIST";
      }
      createFoodItemDto.restaurant_id=new mongoose.Types.ObjectId(createFoodItemDto.restaurant_id)
     let food= new this.fooditemModel({...createFoodItemDto})
    return  await food.save();
    }

  async findAll(restaurant_id) {
    return await this.fooditemModel.find({
      "restaurant_id":new mongoose.Types.ObjectId(restaurant_id)
    }).exec();
  }

  async findOne(restaurant_id,food_item_id) {
    return  await this.fooditemModel.findOne({
      "restaurant_id":new mongoose.Types.ObjectId(restaurant_id),
      "_id":new mongoose.Types.ObjectId(food_item_id)
     }).exec();
  }

  async update( updateFoodItemDto: UpdateFoodItemDto) {

    const existingFoodItem = await this.fooditemModel.findOne({
     $expr: {
        $and: [
         { 
        $eq: [
          { $replaceAll: { input: "$name", find: " ", replacement: "" } },
            updateFoodItemDto.name.replace(/\s+/g, '')
        ]
      },
      { $eq: ["$restaurant_id", new mongoose.Types.ObjectId(updateFoodItemDto.restaurant_id)] },
      { $ne: ["$veg_nonveg", updateFoodItemDto.veg_nonveg] },
      { $eq: ["$_id", new mongoose.Types.ObjectId(updateFoodItemDto.food_item_id)] }
    ]
  }
});

if (existingFoodItem) {
  return "ALREADY_EXIST";
}
    return await this.fooditemModel.findOneAndUpdate({
      "restaurant_id":new mongoose.Types.ObjectId(updateFoodItemDto.restaurant_id),
      "_id":new mongoose.Types.ObjectId(updateFoodItemDto.food_item_id)
    },{
      $set:{...updateFoodItemDto}
    },{
      new:true
    }
  );
   
  }

  async remove(body) {
    
    return await this.fooditemModel.findOneAndDelete({
      "_id":new mongoose.Types.ObjectId(body.food_item_id),
      "restaurant_id":new mongoose.Types.ObjectId(body.restaurant_id)
    })
  }
  async updateInStock(body){
  return  await this.fooditemModel.findOneAndUpdate({
    "_id":new mongoose.Types.ObjectId(body.food_item_id),
    "restaurant_id":new mongoose.Types.ObjectId(body.restaurant_id)
   },{
      "in_stock":body.in_stock
   });
  }
}
