import { Injectable } from '@nestjs/common';
import { CreateFoodItemDto } from './dto/create-food-item.dto';
import { UpdateFoodItemDto } from './dto/update-food-item.dto';
import { InjectModel } from '@nestjs/mongoose';
import { FoodItem } from './entities/food-item.entity';
import mongoose,{Model} from "mongoose"
import { getObjectId } from 'src/common/utilities/500';
import { MenuFoodItem } from '../menu-food-item/entities/menu-food-item.entity';
import { MenuGroup } from '../menu-group/entities/menu-group.entity';
@Injectable()
export class FoodItemService {
   constructor(@InjectModel(FoodItem.name) private readonly fooditemModel:Model<FoodItem>,
    @InjectModel(MenuFoodItem.name) private readonly menuFoodItem:Model<MenuFoodItem>,
    @InjectModel(MenuGroup.name) private readonly  menuGroup:Model<MenuGroup>
  ){
   }
  async create(createFoodItemDto: CreateFoodItemDto) {
    createFoodItemDto.restaurant_id=getObjectId(createFoodItemDto.restaurant_id)
    createFoodItemDto.dish_type_id=getObjectId(createFoodItemDto.dish_type_id)
     let data= await this.fooditemModel.findOne({
  $expr: {
    $and: [
      {
        $eq: [
          { $replaceAll: { input: "$name", find: " ", replacement: "" } },
          createFoodItemDto.name.replace(/\s+/g, '')
        ]
      },
      { $eq: ["$restaurant_id", createFoodItemDto.restaurant_id] },
      { $eq: ["$veg_nonveg", createFoodItemDto.veg_nonveg] },
      { $eq: ["$dish_type_id", createFoodItemDto.dish_type_id] },

    ]
  }
});
      if(data){
        return "ALREADY_EXIST";
      }
      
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
      { $eq: ["$veg_nonveg", updateFoodItemDto.veg_nonveg] },
      { $ne: ["$_id", new mongoose.Types.ObjectId(updateFoodItemDto.food_item_id)] }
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
 async foodItemsOfMenuGroupList(restaurant_id){
   let data=await this.menuGroup.aggregate([
      {
        $match:{
          "restaurant_id":getObjectId(restaurant_id)
        }
      },
      
      {
          $lookup:{
            "from":"menu-food-item",
            "localField":"_id",
            "foreignField":"category_id",
            "as":"menu_food"
          }
      },
      {
        $unwind: {
          path: "$menu_food",
          preserveNullAndEmptyArrays: true // in case the array is empty
        }
       
      },

      {
        $lookup:{
         "from":"food-items",
         "localField":"menu_food.food_item_id" ,
         "foreignField":"_id",
         "as":"food_items"          
        }
      },
      {
        $unwind: {
          path: "$food_items",
          preserveNullAndEmptyArrays: true // in case the array is empty
        }
       
      },
      {
        $project: {
          name: 1, // The category name
          "food_items": 1, // The array of food items associated with this category
        },
      },
      {
        $group: {
          "_id": '$_id', // Group by category _id
          "name": { $first: '$name' }, // Get the category name
          "expandable": { $first: true },
          "food_items": { $push: '$food_items' }, // Collect all the food items under each category
        },
      },
      // {
      //   $project: {
      //     name: 1,
      //     food_items: 1, // Clean the output structure to show the food items under each category
      //   },
      // },
    ]);
    let data2=  await this.fooditemModel.aggregate([
        {
          $match:{"restaurant_id":getObjectId(restaurant_id)}
        },
        {
          $lookup:{
            "from":"menu-food-item",
            "localField":"_id",
            "foreignField":"food_item_id",
            "as":"other_food_items"
          }
        },
        {
          $match: {
            "other_food_items": { $size: 0 }
          }
        },
        {
          
            $project: {
              _id: 0,  // Remove _id if you don't need it
           
                name: { $literal: "other_food_items" },
                "expandable": { $literal: true },
                food_items: [{
                  _id: "$_id",
                  name: "$name",
                  restaurant_id: "$restaurant_id",
                  image: "$image",
                  dish_type_id: "$dish_type_id",
                  veg_nonveg: "$veg_nonveg",
                  tag: "$tag",
                  status: "$status",
                  default_price: "$default_price",
                  selling_price: "$selling_price",
                  description: "$description",
                  recomended: "$recomended",
                  in_stock: "$in_stock",
                  createdAt: "$createdAt",
                  updatedAt: "$updatedAt",
                  __v: "$__v"
                }]
              }
            
         
        }

       
      ])
       return {"food_items": [...data, ...data2]}
      //return {"food-items":data,"other-food-items":data2}
 }

}
