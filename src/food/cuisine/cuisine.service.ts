import { Injectable } from '@nestjs/common';
import { CreateCuisineDto } from './dto/create-cuisine.dto';
import { UpdateCuisineDto } from './dto/update-cuisine.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Cuisine } from './entities/cuisine.entity';
import { Model } from 'mongoose';
import { getObjectId } from 'src/common/utilities/500';
@Injectable()
export class CuisineService {
  constructor(
    @InjectModel('Cuisine') private readonly cuisineModel: Model<Cuisine>,
  ) {}
  async create(createCuisineDto: CreateCuisineDto) {
    const session = await this.cuisineModel.db.startSession();
    try {
      session.startTransaction();
      if (
        this.cuisineModel.find({
          $expr: {
            $and: [
              {
                $eq: [
                  {
                    $replaceAll: { input: '$name', find: ' ', replacement: '' },
                  },
                  createCuisineDto.name.replace(/\s+/g, ''),
                ],
              },
            ],
          },
        })
      ) {
        return 'ALREADY_EXIST';
      }
      const data = new this.cuisineModel({ ...createCuisineDto });
      await data.save();
      await session.commitTransaction();
      session.endSession();
      return data;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }

  async findAll() {
    const session = await this.cuisineModel.db.startSession();
    try {
      session.startTransaction();
      const data = await this.cuisineModel.find({});
      await session.commitTransaction();
      session.endSession();
      return data;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }

  async findOne(cuisine_id) {
    const session = await this.cuisineModel.db.startSession();
    try {
      session.startTransaction();
      const data = await this.cuisineModel.findOne({
        _id: getObjectId(cuisine_id),
      });
      await session.commitTransaction();
      session.endSession();
      return data;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }

  async update(updateCuisineDto: UpdateCuisineDto) {
    const session = await this.cuisineModel.db.startSession();
    try {
      session.startTransaction();
      if (
        this.cuisineModel.find({
          $expr: {
            $and: [
              {
                $eq: [
                  {
                    $replaceAll: { input: '$name', find: ' ', replacement: '' },
                  },
                  updateCuisineDto.name.replace(/\s+/g, ''),
                ],
              },
              {
                $ne: { _id: getObjectId(updateCuisineDto.cuisine_id) },
              },
            ],
          },
        })
      ) {
        return 'ALREADY_EXIST';
      }
      const data = await this.cuisineModel.findOneAndUpdate(
        { _id: getObjectId(updateCuisineDto.cuisine_id) },
        {
          $set: { ...updateCuisineDto },
        },
        {
          new: true,
        },
      );
      await session.commitTransaction();
      session.endSession();
      return data;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }

  async remove(cuisine_id) {
    const session = await this.cuisineModel.db.startSession();
    try {
      session.startTransaction();
      const data = await this.cuisineModel.findOneAndDelete({
        _id: getObjectId(cuisine_id),
      });
      await session.commitTransaction();
      session.endSession();
      return data;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }
}
