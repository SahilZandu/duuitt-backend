import { Injectable } from '@nestjs/common';
import { CreateDishItemDto } from './dto/create-dish-item.dto';
import { UpdateDishItemDto } from './dto/update-dish-item.dto';
import { InjectModel } from '@nestjs/mongoose';
import { DishItem } from './entities/dish-item.entity';
import mongoose, { Model } from 'mongoose';
import { getObjectId } from 'src/common/utilities/500';
import { MenuFoodItem } from '../menu-food-item/entities/menu-food-item.entity';
@Injectable()
export class DishItemsService {
  constructor(
    @InjectModel('DishItem') private readonly dishItemModel: Model<DishItem>,
    @InjectModel('MenuFoodItem')
    private readonly menuFoodItemModel: Model<MenuFoodItem>,
  ) {}
  // async create(createDishItemDto: CreateDishItemDto) {
  //   const session = await this.dishItemModel.db.startSession();
  //   session.startTransaction();
  //   try {
  //     createDishItemDto.restaurant_id = getObjectId(
  //       createDishItemDto.restaurant_id,
  //     );
  //     createDishItemDto.dish_category_id = getObjectId(
  //       createDishItemDto.dish_category_id,
  //     );
  //     createDishItemDto.variants = JSON.parse(createDishItemDto.variants);
  //     createDishItemDto.combinations = JSON.parse(
  //       createDishItemDto.combinations,
  //     );
  //     createDishItemDto.addon = JSON.parse(createDishItemDto.addon);
  //     createDishItemDto.title = '';
  //     let data = new this.dishItemModel({ ...createDishItemDto });
  //     data = await data.save();
  //     session.commitTransaction();
  //     session.endSession();
  //     return data;
  //   } catch (err) {
  //     session.abortTransaction();
  //     session.endSession();
  //     throw Error();
  //   }
  // }
  async create(createDishItemDto: CreateDishItemDto) {
    const session = await this.dishItemModel.db.startSession();
    session.startTransaction();

    try {
      // Convert IDs
      createDishItemDto.restaurant_id = getObjectId(
        createDishItemDto.restaurant_id,
      );
      createDishItemDto.dish_category_id = getObjectId(
        createDishItemDto.dish_category_id,
      );

      // Parse JSON fields
      createDishItemDto.variants = JSON.parse(createDishItemDto.variants);
      createDishItemDto.combinations = JSON.parse(
        createDishItemDto.combinations,
      );
      createDishItemDto.addon = JSON.parse(createDishItemDto.addon);

      // Normalize name
      const dishName = createDishItemDto.name?.trim().toLowerCase();

      // Check for existing dish
      const existingDish = await this.dishItemModel.findOne({
        restaurant_id: createDishItemDto.restaurant_id,
        name: { $regex: new RegExp('^' + dishName + '$', 'i') },
        veg_nonveg: createDishItemDto.veg_nonveg,
      });

      if (existingDish) {
        await session.abortTransaction();
        session.endSession();
        return {
          statusCode: 400,
          message:
            'Dish item with the same name and veg/non-veg type already exists for this restaurant.',
          status: 'failure',
          data: null,
        };
      }

      // Proceed with save
      createDishItemDto.title = dishName;
      let data = new this.dishItemModel({ ...createDishItemDto });
      data = await data.save({ session });

      await session.commitTransaction();
      session.endSession();

      return {
        statusCode: 200,
        message: 'Dish item created successfully',
        status: 'success',
        data: data,
      };
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      return {
        statusCode: 500,
        message: 'Something went wrong while creating the dish item.',
        status: 'failure',
        data: null,
      };
    }
  }

  async createMultiple(createDishItemDto) {
    const session = await this.dishItemModel.db.startSession();
    session.startTransaction();
    try {
      const f = [];
      for (const item of createDishItemDto) {
        item.restaurant_id = getObjectId(item.restaurant_id);
        item.dish_category_id = getObjectId(item.dish_category_id);
        item.variants = JSON.parse(item.variants);
        item.combinations = JSON.parse(item.combinations);
        item.addon = JSON.parse(item.addon);
        item.title = '';
        let data = new this.dishItemModel({ ...item });
        data = await data.save();
        f.push(data);
      }
      await session.commitTransaction();
      session.endSession();
      return f;
    } catch (err) {
      console.log(err);
      await session.abortTransaction();
      session.endSession();
      throw Error();
    }
  }

  async findAll(vendor_id) {
    const session = await this.dishItemModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.dishItemModel
        .find({
          restaurant_id: getObjectId(vendor_id),
        })
        .exec();
      session.commitTransaction();
      session.endSession();
      return data;
    } catch (err) {
      session.abortTransaction();
      session.endSession();
      throw Error();
    }
  }

  async findOne(product_id) {
    const session = await this.dishItemModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.dishItemModel
        .find({
          _id: getObjectId(product_id),
        })
        .exec();
      session.commitTransaction();
      session.endSession();
      return data;
    } catch (err) {
      session.abortTransaction();
      session.endSession();
      throw Error();
    }
  }

  async update(data) {
    const session = await this.dishItemModel.db.startSession();
    session.startTransaction();
    try {
      data.dish_category_id = getObjectId(data.dish_category_id);
      data.dish_item_id = getObjectId(data.dish_item_id);
      data.restaurant_id = getObjectId(data.restaurant_id);
      data.variants = data.variants ? JSON.parse(data.variants) : [];
      data.combinations = data.combinations
        ? JSON.parse(data.combinations)
        : [];
      data.addon = data.addon ? JSON.parse(data.addon) : [];
      // Normalize name for consistent comparison
      const dishName = data.name?.trim().toLowerCase();

      // Check for duplicates — exclude current item by ID
      const duplicateDish = await this.dishItemModel.findOne({
        _id: { $ne: data.dish_item_id },
        restaurant_id: data.restaurant_id,
        name: { $regex: new RegExp('^' + dishName + '$', 'i') },
        veg_nonveg: data.veg_nonveg,
      });

      if (duplicateDish) {
        await session.abortTransaction();
        session.endSession();
        return {
          statusCode: 400,
          status: 'failure',
          message:
            'Dish item with the same name and veg/non-veg type already exists for this restaurant.',
          data: null,
        };
      }

      let output = await this.dishItemModel.findOneAndUpdate(
        {
          _id: data.dish_item_id,
          restaurant_id: data.restaurant_id,
        },
        {
          $set: { ...data },
        },
        {
          new: true,
        },
      );
      session.commitTransaction();
      session.endSession();
      return output;
    } catch (err) {
      session.abortTransaction();
      session.endSession();
      throw Error();
    }
  }

  async remove(id, restaurant_id) {
    const session = await this.dishItemModel.db.startSession();
    session.startTransaction();
    try {
      session.commitTransaction();
      session.endSession();
    } catch (err) {
      session.abortTransaction();
      session.endSession();
      throw Error();
    }
    let data = await this.dishItemModel
      .findOneAndDelete({
        _id: getObjectId(id),
        restaurant_id: getObjectId(restaurant_id),
      })
      .exec();
    await this.menuFoodItemModel.updateMany(
      {
        restaurant_id: getObjectId(restaurant_id),
        dish_item_id: getObjectId(id),
      },
      {
        $set: { dish_item_id: null },
      },
    );
    return data;
  }
}
