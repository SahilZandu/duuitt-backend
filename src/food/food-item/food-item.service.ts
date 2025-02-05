import { Injectable } from '@nestjs/common';
import { CreateDishItemDto } from '../dish-items/dto/create-dish-item.dto';
import { UpdateDishItemDto } from '../dish-items/dto/update-dish-item.dto';
import { InjectModel } from '@nestjs/mongoose';
import { FoodItem } from './entities/food-item.entity';
import mongoose,{Model} from "mongoose"
import { getObjectId } from 'src/common/utilities/500';
import { MenuFoodItem } from '../menu-food-item/entities/menu-food-item.entity';
import { MenuGroup } from '../menu-group/entities/menu-group.entity';
import { DishItem } from '../dish-items/entities/dish-item.entity';
@Injectable()
export class FoodItemService {
   constructor(@InjectModel(FoodItem.name) private readonly fooditemModel:Model<FoodItem>,
    @InjectModel(MenuFoodItem.name) private readonly menuFoodItem:Model<MenuFoodItem>,
    @InjectModel(MenuGroup.name) private readonly  menuGroup:Model<MenuGroup>,
    @InjectModel(DishItem.name) private readonly  dishItemModel:Model<DishItem>
  ){
   }
  async create(updateDishItemDto: UpdateDishItemDto) {
//     createDishItemDto.restaurant_id=getObjectId(createDishItemDto.restaurant_id)
//     createDishItemDto.dish_item_id=getObjectId(createDishItemDto.dish_item_id);
//      let data= await this.dishItemModel.findOne({
//   $expr: {
//     $and: [
//       {
//         $eq: [
//           { $replaceAll: { input: "$name", find: " ", replacement: "" } },
//           createDishItemDto.name.replace(/\s+/g, '')
//         ]
//       },
//       { $eq: ["$restaurant_id", createDishItemDto.restaurant_id] },
//       { $eq: ["$veg_nonveg", createDishItemDto.veg_nonveg] },
//       { $eq: ["$_id", createDishItemDto.dish_item_id] },
//     ]
//   }
// });
//       if(data){
//         createDishItemDto.title=createDishItemDto.name
//         delete createDishItemDto.name
//         createDishItemDto.variants=JSON.parse(createDishItemDto.variants) 
//        // createDishItemDto.combinations=JSON.parse(createDishItemDto.combinations)  
//        return  await this.dishItemModel.findOneAndUpdate({
//           "_id":createDishItemDto.dish_item_id
//         },{
//           $set:{...createDishItemDto}
//         },{
//           new:true
//         })
       
//       }
//       else{
//         let food= new this.dishItemModel({...createDishItemDto})
//         return  await food.save();
//       }
updateDishItemDto.restaurant_id=getObjectId(updateDishItemDto.restaurant_id)
updateDishItemDto.dish_item_id=getObjectId(updateDishItemDto.dish_item_id)
if(updateDishItemDto.name){
  const existingFoodItem = await this.dishItemModel.findOne({
    $expr: {
       $and: [
        { 
       $eq: [
         { $replaceAll: { input: "$name", find: " ", replacement: "" } },
         updateDishItemDto.name.replace(/\s+/g, '')
       ]
     },
     { $eq: ["$restaurant_id", updateDishItemDto.restaurant_id] },
     { $eq: ["$veg_nonveg", updateDishItemDto.veg_nonveg] },
     { $ne: ["$_id", updateDishItemDto.dish_item_id] }
   ]
 }
});

if (existingFoodItem) {
 return "ALREADY_EXIST";
}
}

//return updateDishItemDto
updateDishItemDto.variants=JSON.parse(updateDishItemDto.variants)
updateDishItemDto.combinations=JSON.parse(updateDishItemDto.combinations)  
return await this.dishItemModel.findOneAndUpdate({
  "restaurant_id":updateDishItemDto.restaurant_id,
  "_id":updateDishItemDto.dish_item_id
},{
  $set:{...updateDishItemDto}
},{
  new:true
}
);


    }

  async findAll(restaurant_id) {
    return await this.dishItemModel.find({
      "restaurant_id":new mongoose.Types.ObjectId(restaurant_id)
    }).exec();
  }

  async findOne(restaurant_id,dish_item_id) {
    return  await this.dishItemModel.findOne({
      "restaurant_id":new mongoose.Types.ObjectId(restaurant_id),
      "_id":new mongoose.Types.ObjectId(dish_item_id)
     }).exec();
  }

  async update( updateDishItemDto: UpdateDishItemDto) {
    updateDishItemDto.restaurant_id=getObjectId(updateDishItemDto.restaurant_id)
    updateDishItemDto.dish_item_id=getObjectId(updateDishItemDto.dish_item_id)
    if(updateDishItemDto.name){
      const existingFoodItem = await this.dishItemModel.findOne({
        $expr: {
           $and: [
            { 
           $eq: [
             { $replaceAll: { input: "$name", find: " ", replacement: "" } },
             updateDishItemDto.name.replace(/\s+/g, '')
           ]
         },
         { $eq: ["$restaurant_id", updateDishItemDto.restaurant_id] },
         { $eq: ["$veg_nonveg", updateDishItemDto.veg_nonveg] },
         { $ne: ["$_id", updateDishItemDto.dish_item_id] }
       ]
     }
   });
   
   if (existingFoodItem) {
     return "ALREADY_EXIST";
   }
    }

//return updateDishItemDto
updateDishItemDto.variants=JSON.parse(updateDishItemDto.variants)
updateDishItemDto.combinations=JSON.parse(updateDishItemDto.combinations)  
    return await this.dishItemModel.findOneAndUpdate({
      "restaurant_id":updateDishItemDto.restaurant_id,
      "_id":updateDishItemDto.dish_item_id
    },{
      $set:{...updateDishItemDto}
    },{
      new:true
    }
  );
   
  }

  async remove(body) {
    
    return await this.dishItemModel.findOneAndDelete({
      "_id":new mongoose.Types.ObjectId(body.dish_item_id),
      "restaurant_id":new mongoose.Types.ObjectId(body.restaurant_id)
    })
  }
  async updateInStock(body){
  return  await this.dishItemModel.findOneAndUpdate({
    "_id":new mongoose.Types.ObjectId(body.dish_item_id),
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
         "from":"dish-item",
         "localField":"menu_food.dish_item_id" ,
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
    let data2=  await this.dishItemModel.aggregate([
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
       
      ])
      let obj={
        "_id":"123",
        "name":"other_food_items",
        "food_items":[...data2],
        "expandable":true


      }
       return {"food_items": [...data, ...[obj]]}
      //return {"food-items":data,"other-food-items":data2}
 }

}
