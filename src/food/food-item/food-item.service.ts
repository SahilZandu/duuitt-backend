import { Injectable } from '@nestjs/common';
import { CreateDishItemDto } from '../dish-items/dto/create-dish-item.dto';
import { UpdateDishItemDto } from '../dish-items/dto/update-dish-item.dto';
import { InjectModel } from '@nestjs/mongoose';
import { FoodItem } from './entities/food-item.entity';
import mongoose, { Model } from 'mongoose';
import { getObjectId } from 'src/common/utilities/500';
import { MenuFoodItem } from '../menu-food-item/entities/menu-food-item.entity';
import { MenuGroup } from '../menu-group/entities/menu-group.entity';
import { DishItem } from '../dish-items/entities/dish-item.entity';
@Injectable()
export class FoodItemService {
  constructor(
    @InjectModel(FoodItem.name) private readonly fooditemModel: Model<FoodItem>,
    @InjectModel(MenuFoodItem.name)
    private readonly menuFoodItem: Model<MenuFoodItem>,
    @InjectModel(MenuGroup.name) private readonly menuGroup: Model<MenuGroup>,
    @InjectModel(DishItem.name) private readonly dishItemModel: Model<DishItem>,
  ) {}
  // async create(updateDishItemDto: CreateDishItemDto) {
  //   updateDishItemDto.restaurant_id = getObjectId(
  //     updateDishItemDto.restaurant_id,
  //   );
  //   updateDishItemDto.dish_category_id = getObjectId(
  //     updateDishItemDto.dish_category_id,
  //   );
  //   const existingFoodItem = await this.dishItemModel.findOne({
  //     $expr: {
  //       $and: [
  //         {
  //           $eq: [
  //             { $replaceAll: { input: '$name', find: ' ', replacement: '' } },
  //             updateDishItemDto.name.replace(/\s+/g, ''),
  //           ],
  //         },
  //         { $eq: ['$restaurant_id', updateDishItemDto.restaurant_id] },
  //         { $eq: ['$veg_nonveg', updateDishItemDto.veg_nonveg] },
  //         { $eq: ['$dish_category_id', updateDishItemDto.dish_category_id] },
  //       ],
  //     },
  //   });
  //   if (existingFoodItem) {
  //     return 'ALREDY_EXIST';
  //   } else {
  //     updateDishItemDto.variants = JSON.parse(updateDishItemDto.variants);
  //     updateDishItemDto.combinations = JSON.parse(
  //       updateDishItemDto.combinations,
  //     );
  //     updateDishItemDto.addon = JSON.parse(updateDishItemDto.addon);
  //     let data = new this.dishItemModel({ ...updateDishItemDto });
  //     return await data.save();
  //   }
  // }
  async create(updateDishItemDto: CreateDishItemDto) {
    updateDishItemDto.restaurant_id = getObjectId(
      updateDishItemDto.restaurant_id,
    );
    updateDishItemDto.dish_category_id = getObjectId(
      updateDishItemDto.dish_category_id,
    );

    const normalizedName = updateDishItemDto.name.replace(/\s+/g, '');

    const existingFoodItem = await this.dishItemModel.findOne({
      $expr: {
        $and: [
          {
            $eq: [
              { $replaceAll: { input: '$name', find: ' ', replacement: '' } },
              normalizedName,
            ],
          },
          { $eq: ['$restaurant_id', updateDishItemDto.restaurant_id] },
          { $eq: ['$veg_nonveg', updateDishItemDto.veg_nonveg] },
        ],
      },
    });

    if (existingFoodItem) {
      return 'ALREADY_EXIST';
    }

    // Safely parse JSON fields
    updateDishItemDto.variants = JSON.parse(updateDishItemDto.variants || '[]');
    updateDishItemDto.combinations = JSON.parse(
      updateDishItemDto.combinations || '[]',
    );
    updateDishItemDto.addon = JSON.parse(updateDishItemDto.addon || '[]');

    const newItem = new this.dishItemModel({ ...updateDishItemDto });
    return await newItem.save();
  }

  async findAll(restaurant_id) {
    return await this.dishItemModel
      .find({
        restaurant_id: new mongoose.Types.ObjectId(restaurant_id),
      })
      .exec();
  }

  async findOne(restaurant_id, dish_item_id) {
    return await this.dishItemModel
      .findOne({
        restaurant_id: new mongoose.Types.ObjectId(restaurant_id),
        _id: new mongoose.Types.ObjectId(dish_item_id),
      })
      .exec();
  }

  // async update(updateDishItemDto: UpdateDishItemDto) {
  //   updateDishItemDto.restaurant_id = getObjectId(
  //     updateDishItemDto.restaurant_id,
  //   );
  //   updateDishItemDto.dish_category_id = getObjectId(
  //     updateDishItemDto.dish_category_id,
  //   );
  //   updateDishItemDto.dish_item_id = getObjectId(
  //     updateDishItemDto.dish_item_id,
  //   );
  //   if (updateDishItemDto.name) {
  //     const existingFoodItem = await this.dishItemModel.findOne({
  //       $expr: {
  //         $and: [
  //           {
  //             $eq: [
  //               { $replaceAll: { input: '$name', find: ' ', replacement: '' } },
  //               updateDishItemDto.name.replace(/\s+/g, ''),
  //             ],
  //           },
  //           { $eq: ['$restaurant_id', updateDishItemDto.restaurant_id] },
  //           { $eq: ['$veg_nonveg', updateDishItemDto.veg_nonveg] },
  //           { $ne: ['$_id', updateDishItemDto.dish_item_id] },
  //           { $eq: ['$dish_category_id', updateDishItemDto.dish_category_id] },
  //         ],
  //       },
  //     });

  //     if (existingFoodItem) {
  //       return 'ALREADY_EXIST';
  //     }
  //   }

  //   //return updateDishItemDto
  //   updateDishItemDto.variants = updateDishItemDto.variants
  //     ? JSON.parse(updateDishItemDto.variants)
  //     : [];
  //   updateDishItemDto.combinations = updateDishItemDto.combinations
  //     ? JSON.parse(updateDishItemDto.combinations)
  //     : [];
  //   updateDishItemDto.addon = updateDishItemDto.addon
  //     ? JSON.parse(updateDishItemDto.addon)
  //     : [];
  //   return await this.dishItemModel.findOneAndUpdate(
  //     {
  //       restaurant_id: updateDishItemDto.restaurant_id,
  //       _id: updateDishItemDto.dish_item_id,
  //     },
  //     {
  //       $set: { ...updateDishItemDto },
  //     },
  //     {
  //       new: true,
  //     },
  //   );
  // }
  async update(updateDishItemDto: UpdateDishItemDto) {
    updateDishItemDto.restaurant_id = getObjectId(
      updateDishItemDto.restaurant_id,
    );
    updateDishItemDto.dish_category_id = getObjectId(
      updateDishItemDto.dish_category_id,
    );
    updateDishItemDto.dish_item_id = getObjectId(
      updateDishItemDto.dish_item_id,
    );

    if (updateDishItemDto.name) {
      const normalizedName = updateDishItemDto.name
        .replace(/\s+/g, '')
        .toLowerCase();

      const existingFoodItem = await this.dishItemModel.findOne({
        $expr: {
          $and: [
            {
              $eq: [
                {
                  $toLower: {
                    $replaceAll: { input: '$name', find: ' ', replacement: '' },
                  },
                },
                normalizedName,
              ],
            },
            { $eq: ['$restaurant_id', updateDishItemDto.restaurant_id] },
            { $eq: ['$veg_nonveg', updateDishItemDto.veg_nonveg] },
            { $eq: ['$dish_category_id', updateDishItemDto.dish_category_id] },
            { $ne: ['$_id', updateDishItemDto.dish_item_id] }, // Exclude self
          ],
        },
      });

      if (existingFoodItem) {
        return 'ALREADY_EXIST';
      }
    }

    // Parse fields safely
    updateDishItemDto.variants = updateDishItemDto.variants
      ? JSON.parse(updateDishItemDto.variants)
      : [];
    updateDishItemDto.combinations = updateDishItemDto.combinations
      ? JSON.parse(updateDishItemDto.combinations)
      : [];
    updateDishItemDto.addon = updateDishItemDto.addon
      ? JSON.parse(updateDishItemDto.addon)
      : [];

    // Perform update
    return await this.dishItemModel.findOneAndUpdate(
      {
        _id: updateDishItemDto.dish_item_id,
        restaurant_id: updateDishItemDto.restaurant_id,
      },
      {
        $set: { ...updateDishItemDto },
      },
      { new: true },
    );
  }

  async remove(body) {
    return await this.dishItemModel.findOneAndDelete({
      _id: new mongoose.Types.ObjectId(body.dish_item_id),
      restaurant_id: new mongoose.Types.ObjectId(body.restaurant_id),
    });
  }
  async updateInStock(body) {
    return await this.dishItemModel.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(body.dish_item_id),
        restaurant_id: new mongoose.Types.ObjectId(body.restaurant_id),
      },
      {
        in_stock: body.in_stock,
      },
    );
  }
  async foodItemsOfMenuGroupList(restaurant_id) {
    //  let data=await this.menuGroup.aggregate([
    //     {
    //       $match:{
    //         "restaurant_id":getObjectId(restaurant_id)
    //       }
    //     },

    //     {
    //         $lookup:{
    //           "from":"menu-food-item",
    //           "localField":"_id",
    //           "foreignField":"category_id",
    //           "as":"menu_food"
    //         }
    //     },
    //     {
    //       $unwind: {
    //         path: "$menu_food",
    //         preserveNullAndEmptyArrays: true // in case the array is empty
    //       }

    //     },

    //     {
    //       $lookup:{
    //        "from":"dish-item",
    //        "localField":"menu_food.dish_item_id" ,
    //        "foreignField":"_id",
    //        "as":"food_items"
    //       }
    //     },
    //     {
    //       $unwind: {
    //         path: "$food_items",
    //         preserveNullAndEmptyArrays: true // in case the array is empty
    //       }

    //     },
    //     {
    //       $project: {
    //         name: 1, // The category name
    //         "food_items": 1, // The array of food items associated with this category
    //       },
    //     },
    //     {
    //       $group: {
    //         "_id": '$_id', // Group by category _id
    //         "name": { $first: '$name' }, // Get the category name
    //         "expandable": { $first: true },
    //         "food_items": { $push: '$food_items' }, // Collect all the food items under each category
    //       },
    //     },
    //     // {
    //     //   $project: {
    //     //     name: 1,
    //     //     food_items: 1, // Clean the output structure to show the food items under each category
    //     //   },
    //     // },
    //   ]);
    let data = await this.menuGroup.aggregate([
      {
        $match: {
          restaurant_id: getObjectId(restaurant_id),
        },
      },
      {
        $lookup: {
          from: 'menu-food-item',
          localField: '_id',
          foreignField: 'category_id',
          as: 'menu_food',
        },
      },
      {
        $unwind: {
          path: '$menu_food',
          preserveNullAndEmptyArrays: true, // in case the array is empty
        },
      },
      {
        $lookup: {
          from: 'dish-item',
          localField: 'menu_food.dish_item_id',
          foreignField: '_id',
          as: 'food_items',
        },
      },
      {
        $unwind: {
          path: '$food_items',
          preserveNullAndEmptyArrays: true, // in case the array is empty
        },
      },
      {
        $addFields: {
          'food_items.new_id': {
            $map: {
              input: { $range: [0, 10] }, // Create an array with 10 elements for a 10-character string
              as: 'i',
              in: {
                $substr: [
                  {
                    $arrayElemAt: [
                      [
                        'A',
                        'B',
                        'C',
                        'D',
                        'E',
                        'F',
                        'G',
                        'H',
                        'I',
                        'J',
                        'K',
                        'L',
                        'M',
                        'N',
                        'O',
                        'P',
                        'Q',
                        'R',
                        'S',
                        'T',
                        'U',
                        'V',
                        'W',
                        'X',
                        'Y',
                        'Z',
                        'a',
                        'b',
                        'c',
                        'd',
                        'e',
                        'f',
                        'g',
                        'h',
                        'i',
                        'j',
                        'k',
                        'l',
                        'm',
                        'n',
                        'o',
                        'p',
                        'q',
                        'r',
                        's',
                        't',
                        'u',
                        'v',
                        'w',
                        'x',
                        'y',
                        'z',
                        '0',
                        '1',
                        '2',
                        '3',
                        '4',
                        '5',
                        '6',
                        '7',
                        '8',
                        '9',
                      ], // Possible characters
                      {
                        $floor: { $multiply: [{ $rand: {} }, 62] }, // Random number between 0-61 (for 62 possible characters)
                      },
                    ],
                  },
                  0,
                  1,
                ],
              },
            },
          },
        },
      },
      {
        $addFields: {
          'food_items.new_id': {
            $reduce: {
              input: '$food_items.new_id', // Array of random characters
              initialValue: '',
              in: { $concat: ['$$value', '$$this'] }, // Concatenate all characters to form the final string
            },
          },
        },
      },

      {
        $project: {
          name: 1, // The category name
          food_items: 1, // The array of food items with the new_id field added
        },
      },
      {
        $group: {
          _id: '$_id', // Group by category _id
          name: { $first: '$name' }, // Get the category name
          expandable: { $first: true },
          food_items: { $push: '$food_items' }, // Collect all the food items under each category
        },
      },
    ]);

    // let data2=  await this.dishItemModel.aggregate([
    //     {
    //       $match:{"restaurant_id":getObjectId(restaurant_id)}
    //     },
    //     {
    //       $lookup:{
    //         "from":"menu-food-item",
    //         "localField":"_id",
    //         "foreignField":"food_item_id",
    //         "as":"other_food_items"
    //       }
    //     },
    //     {
    //       $match: {
    //         "other_food_items": { $size: 0 }
    //       }
    //     },

    //   ])
    let data2 = await this.dishItemModel.aggregate([
      {
        $match: {
          restaurant_id: getObjectId(restaurant_id),
        },
      },
      {
        $lookup: {
          from: 'menu-food-item',
          localField: '_id',
          foreignField: 'food_item_id',
          as: 'other_food_items',
        },
      },
      {
        $match: {
          other_food_items: { $size: 0 }, // Only those items with no associated food items
        },
      },
      {
        $addFields: {
          new_id: {
            $map: {
              input: { $range: [0, 10] }, // Create an array with 10 elements for a 10-character string
              as: 'i',
              in: {
                $substr: [
                  {
                    $arrayElemAt: [
                      [
                        'A',
                        'B',
                        'C',
                        'D',
                        'E',
                        'F',
                        'G',
                        'H',
                        'I',
                        'J',
                        'K',
                        'L',
                        'M',
                        'N',
                        'O',
                        'P',
                        'Q',
                        'R',
                        'S',
                        'T',
                        'U',
                        'V',
                        'W',
                        'X',
                        'Y',
                        'Z',
                        'a',
                        'b',
                        'c',
                        'd',
                        'e',
                        'f',
                        'g',
                        'h',
                        'i',
                        'j',
                        'k',
                        'l',
                        'm',
                        'n',
                        'o',
                        'p',
                        'q',
                        'r',
                        's',
                        't',
                        'u',
                        'v',
                        'w',
                        'x',
                        'y',
                        'z',
                        '0',
                        '1',
                        '2',
                        '3',
                        '4',
                        '5',
                        '6',
                        '7',
                        '8',
                        '9',
                      ], // Possible characters
                      {
                        $floor: { $multiply: [{ $rand: {} }, 62] }, // Random number between 0-61 (for 62 possible characters)
                      },
                    ],
                  },
                  0,
                  1,
                ],
              },
            },
          },
        },
      },
      {
        $addFields: {
          new_id: {
            $reduce: {
              input: '$new_id', // Array of random characters
              initialValue: '',
              in: { $concat: ['$$value', '$$this'] }, // Concatenate all characters to form the final string
            },
          },
        },
      },
      // {
      //   $project: {
      //     new_id: 1, // Include the new_id field in the output
      //     // Include other fields as needed, e.g., "name", "_id", etc.
      //   }
      // }
    ]);

    //console.log(data2); // The result now contains a random `new_id` in each `dish_item`

    let obj = {
      _id: '123',
      name: 'other_food_items',
      food_items: [...data2],
      expandable: true,
    };
    return { food_items: [...data, ...[obj]] };
    //return {"food-items":data,"other-food-items":data2}
  }
  async completeYourMealItems(restaurant_id) {
    let g = 'Complete your meal';
    let data = await this.menuGroup.aggregate([
      {
        $match: {
          restaurant_id: getObjectId(restaurant_id),
          $expr: {
            $and: [
              {
                $eq: [
                  {
                    $replaceAll: { input: '$name', find: ' ', replacement: '' },
                  },
                  g.replace(/\s+/g, ''),
                ],
              },
            ],
          },
        },
      },
      {
        $lookup: {
          from: 'menu-food-item',
          localField: '_id',
          foreignField: 'category_id',
          as: 'menu_food',
        },
      },
      {
        $unwind: {
          path: '$menu_food',
          preserveNullAndEmptyArrays: true, // in case the array is empty
        },
      },
      {
        $lookup: {
          from: 'dish-item',
          localField: 'menu_food.dish_item_id',
          foreignField: '_id',
          as: 'food_items',
        },
      },
      {
        $unwind: {
          path: '$food_items',
          preserveNullAndEmptyArrays: true, // in case the array is empty
        },
      },
      {
        $addFields: {
          'food_items.new_id': {
            $map: {
              input: { $range: [0, 10] }, // Create an array with 10 elements for a 10-character string
              as: 'i',
              in: {
                $substr: [
                  {
                    $arrayElemAt: [
                      [
                        'A',
                        'B',
                        'C',
                        'D',
                        'E',
                        'F',
                        'G',
                        'H',
                        'I',
                        'J',
                        'K',
                        'L',
                        'M',
                        'N',
                        'O',
                        'P',
                        'Q',
                        'R',
                        'S',
                        'T',
                        'U',
                        'V',
                        'W',
                        'X',
                        'Y',
                        'Z',
                        'a',
                        'b',
                        'c',
                        'd',
                        'e',
                        'f',
                        'g',
                        'h',
                        'i',
                        'j',
                        'k',
                        'l',
                        'm',
                        'n',
                        'o',
                        'p',
                        'q',
                        'r',
                        's',
                        't',
                        'u',
                        'v',
                        'w',
                        'x',
                        'y',
                        'z',
                        '0',
                        '1',
                        '2',
                        '3',
                        '4',
                        '5',
                        '6',
                        '7',
                        '8',
                        '9',
                      ], // Possible characters
                      {
                        $floor: { $multiply: [{ $rand: {} }, 62] }, // Random number between 0-61 (for 62 possible characters)
                      },
                    ],
                  },
                  0,
                  1,
                ],
              },
            },
          },
        },
      },
      {
        $addFields: { 'food_items.quantity': 0 },
      },
      {
        $addFields: {
          'food_items.new_id': {
            $reduce: {
              input: '$food_items.new_id', // Array of random characters
              initialValue: '',
              in: { $concat: ['$$value', '$$this'] }, // Concatenate all characters to form the final string
            },
          },
        },
      },

      {
        $project: {
          name: 1, // The category name
          food_items: 1, // The array of food items with the new_id field added
        },
      },
      // {
      //   $group: {
      //     _id: '$_id', // Group by category _id
      //     name: { $first: '$name' }, // Get the category name
      //     expandable: { $first: true },
      //     food_items: { $push: '$food_items' }, // Collect all the food items under each category
      //   },
      // },
    ]);

    return data;
  }
}
