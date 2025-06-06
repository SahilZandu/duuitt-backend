import { Injectable } from '@nestjs/common';
import { CreateCategoryFoodDto } from './dto/create-category-food-item.dto';
import { UpdateCategoryFoodDto } from './dto/update-category-food-item.dto';
import { InjectModel } from '@nestjs/mongoose';
import { MenuFoodItem } from './entities/menu-food-item.entity';
import mongoose, { Model } from 'mongoose';
import { getObjectId } from 'src/common/utilities/500';

@Injectable()
export class ManuFoodItemService {
  constructor(
    @InjectModel('MenuFoodItem')
    private readonly menuFoodItemModel: Model<MenuFoodItem>,
  ) {}
  async create(createCategoryFoodDto: CreateCategoryFoodDto) {
    // Convert string IDs to ObjectId
    const restaurantId = getObjectId(createCategoryFoodDto.restaurant_id);
    const categoryId = getObjectId(createCategoryFoodDto.category_id);

    let dishItemIds = [];

    if (
      createCategoryFoodDto.dish_item_id &&
      createCategoryFoodDto.dish_item_id.length > 0
    ) {
      dishItemIds = createCategoryFoodDto.dish_item_id.map((id) =>
        getObjectId(id),
      );
    }

    return await this.menuFoodItemModel.findOneAndUpdate(
      {
        restaurant_id: restaurantId,
        category_id: categoryId,
      },
      {
        $addToSet: {
          dish_item_id: { $each: dishItemIds },
        },
        $setOnInsert: {
          restaurant_id: restaurantId,
          category_id: categoryId,
        },
      },
      {
        new: true,
        upsert: true,
      },
    );
  }

  async findAll(restaurant_id) {}

  async findOne(restaurant_id, category_id) {
    return await this.menuFoodItemModel
      .aggregate([
        {
          $match: {
            restaurant_id: getObjectId(restaurant_id),
            category_id: getObjectId(category_id),
          },
        },
        {
          $lookup: {
            from: 'dish-item',
            localField: 'dish_item_id',
            foreignField: '_id',
            as: 'fooditems',
          },
        },
      ])
      .exec();
  }

  async update(updateCategoryFoodDto: CreateCategoryFoodDto) {
    const restaurantId = getObjectId(updateCategoryFoodDto.restaurant_id);
    const categoryId = getObjectId(updateCategoryFoodDto.category_id);

    let dishItemIds = [];

    if (
      updateCategoryFoodDto.dish_item_id &&
      updateCategoryFoodDto.dish_item_id.length > 0
    ) {
      dishItemIds = updateCategoryFoodDto.dish_item_id.map((id) =>
        getObjectId(id),
      );
    }

    return await this.menuFoodItemModel.findOneAndUpdate(
      {
        restaurant_id: restaurantId,
        category_id: categoryId,
      },
      {
        $addToSet: {
          dish_item_id: { $each: dishItemIds }, // 👈 Only adds new ones
        },
      },
      {
        new: true,
      },
    );
  }

  getObjectId(id: string) {
    return new mongoose.Types.ObjectId(id);
  }

  async remove(
    restaurant_id: string,
    category_id: string,
    food_item_id: string,
  ) {
    const categoryObjectId = this.getObjectId(category_id);
    const restaurantObjectId = this.getObjectId(restaurant_id);

    const result = await this.menuFoodItemModel.findOneAndDelete(
      {
        category_id: categoryObjectId,
        restaurant_id: restaurantObjectId,
      },
      {
        $pull: {
          _id: new mongoose.Types.ObjectId(food_item_id),
        },
      },
    );

    return {
      statusCode: 200,
      data: {
        message: 'Dish item removed successfully',
        modifiedCount: result ? 1 : 0,
      },
      message: 'Record updated successfully',
      status: 'success',
    };
  }

  async deletemMenuItemIndex(food_item_id: string, index: number) {
    const objectId = new mongoose.Types.ObjectId(food_item_id);

    // Step 1: Find the document
    const doc = await this.menuFoodItemModel.findById(objectId);

    if (!doc) {
      throw new Error('Menu item not found');
    }

    // Step 2: Remove the element at the given index
    if (
      Array.isArray(doc.dish_item_id) &&
      index >= 0 &&
      index < doc.dish_item_id.length
    ) {
      doc.dish_item_id.splice(index, 1);
    } else {
      throw new Error('Invalid index');
    }

    // Step 3: Save the updated document
    await doc.save();

    return doc;
  }
}
