import { Injectable } from '@nestjs/common';
import { CreateDishCategoryDto } from './dto/create-dish-category.dto';
import { UpdateDishCategoryDto } from './dto/update-dish-category.dto';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { DishCategory } from './entities/dish-category.entity';
const fs = require('fs');
@Injectable()
export class DishCategoryService {
  constructor(
    @InjectModel('DishCategory')
    private readonly dishCategoryModel: Model<DishCategory>,
  ) {}
  async create(createMenuGroupDto: CreateDishCategoryDto) {
    const session = await this.dishCategoryModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.dishCategoryModel
        .findOne({
          $expr: {
            $and: [
              {
                $eq: [
                  {
                    $replaceAll: { input: '$name', find: ' ', replacement: '' },
                  },
                  createMenuGroupDto.name.replace(/\s+/g, ''),
                ],
              },
            ],
          },
        })
        .exec();
      if (data) {
        return 'ALREADY_EXIST';
      }
      let category = new this.dishCategoryModel({ ...createMenuGroupDto });
      category = await category.save();
      await session.commitTransaction();
      session.endSession();
      return category;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();

      //throw new Error('Something went wrong');
    }
  }
  async findAll() {
    return await this.dishCategoryModel.find({}).sort({ createdAt: -1 }).exec();
  }
  async findOne(id) {
    const session = await this.dishCategoryModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.dishCategoryModel
        .findOne({
          _id: new mongoose.Types.ObjectId(id),
        })
        .exec();
      await session.commitTransaction();
      session.endSession();
      return data;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw Error();
    }
  }
  async update(updateMenuGroupDto: UpdateDishCategoryDto) {
    const session = await this.dishCategoryModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.dishCategoryModel
        .findOne({
          $expr: {
            $and: [
              {
                $eq: [
                  {
                    $replaceAll: { input: '$name', find: ' ', replacement: '' },
                  },
                  updateMenuGroupDto.name.replace(/\s+/g, ''),
                ],
              },

              {
                $ne: [
                  '$_id',
                  new mongoose.Types.ObjectId(
                    updateMenuGroupDto.dish_category_id,
                  ),
                ],
              },
              //{ $eq: ["$restaurant_id", updateMenuGroupDto.restaurant_id] },
            ],
          },
        })
        .exec();
      if (data) {
        return 'ALREADY_EXIST';
      }
      let d = await this.dishCategoryModel.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(updateMenuGroupDto.dish_category_id),
        },
        { $set: { ...updateMenuGroupDto } },
        { new: true },
      );
      session.commitTransaction();
      session.endSession();
      if (updateMenuGroupDto.old_image) {
        try {
          fs.unlink(updateMenuGroupDto.old_image, (err) => {});
        } catch (err) {}
      }
      return d;
    } catch (err) {
      session.abortTransaction();
      session.endSession();
      throw Error();
    }
  }
  async remove(id) {
    const session = await this.dishCategoryModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.dishCategoryModel
        .findOneAndDelete({
          _id: new mongoose.Types.ObjectId(id),
        })
        .exec();
      session.commitTransaction();
      session.endSession();
    } catch (err) {
      session.abortTransaction();
      session.endSession();
    }
  }
}
