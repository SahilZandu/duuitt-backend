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

  async deletemMenuItemIndex(
    restaurant_id: string,
    category_id: string,
    index: number,
  ) {
    const restaurantObjectId = new mongoose.Types.ObjectId(restaurant_id);
    const categoryObjectId = new mongoose.Types.ObjectId(category_id);

    const doc = await this.menuFoodItemModel.findOne({
      restaurant_id: restaurantObjectId,
      category_id: categoryObjectId,
    });

    if (!doc) {
      return {
        statusCode: 404,
        status: 'failed',
        data: null,
        message: 'Menu item not found.',
      };
    }

    if (
      !Array.isArray(doc.dish_item_id) ||
      index < 0 ||
      index >= doc.dish_item_id.length
    ) {
      return {
        statusCode: 400,
        status: 'failed',
        data: null,
        message: 'Invalid index or dish_item_id is not an array.',
      };
    }

    // Delete the item from the array
    doc.dish_item_id.splice(index, 1);

    await doc.save();
    return doc;
  }
}
