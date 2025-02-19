import { Injectable } from '@nestjs/common';
import { CreateManuGroupDto } from './dto/craete-menu-group.dto';
import { UpdateManuGroupDtoDto } from './dto/update-menu-group.dto';
import { MenuGroup } from './entities/menu-group.entity';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
@Injectable()
export class MenuGroupService {
  constructor(
    @InjectModel('MenuGroup') private readonly menuGroupModel: Model<MenuGroup>,
  ) {}
  async create(createCategoryDto: CreateManuGroupDto) {
    let session = await this.menuGroupModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.menuGroupModel
        .findOne({
          $expr: {
            $and: [
              {
                $eq: [
                  {
                    $replaceAll: { input: '$name', find: ' ', replacement: '' },
                  },
                  createCategoryDto.name.replace(/\s+/g, ''),
                ],
              },
              { $eq: ['$restaurant_id', createCategoryDto.restaurant_id] },
            ],
          },
        })
        .exec();
      if (data) {
        return 'ALREADY_EXIST';
      }
      createCategoryDto.restaurant_id = new mongoose.Types.ObjectId(
        createCategoryDto.restaurant_id,
      );
      let category = new this.menuGroupModel({ ...createCategoryDto });
      category = await category.save();

      await session.commitTransaction();
      session.endSession();
      return category;
    } catch (err) {
      session.abortTransaction();
      session.endSession();
      throw Error();
    }
  }

  async findAll(body) {
    return await this.menuGroupModel
      .find({
        restaurant_id: new mongoose.Types.ObjectId(body.restaurant_id),
      })
      .exec();
  }

  async findOne(body) {
    const session = await this.menuGroupModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.menuGroupModel
        .findOne({
          restaurant_id: new mongoose.Types.ObjectId(body.restaurant_id),
          _id: new mongoose.Types.ObjectId(body.category_id),
        })
        .exec();
      session.commitTransaction();
      session.endSession();
      return data;
    } catch (err) {
      session.abortTransaction();
      session.endSession();
    }
  }

  async update(updateCategoryDto: UpdateManuGroupDtoDto) {
    let data = await this.menuGroupModel
      .findOne({
        $expr: {
          $and: [
            {
              $eq: [
                { $replaceAll: { input: '$name', find: ' ', replacement: '' } },
                updateCategoryDto.name.replace(/\s+/g, ''),
              ],
            },
            {
              $eq: [
                '$restaurant_id',
                new mongoose.Types.ObjectId(updateCategoryDto.restaurant_id),
              ],
            },
            {
              $ne: [
                '$_id',
                new mongoose.Types.ObjectId(updateCategoryDto.category_id),
              ],
            },
          ],
        },
      })
      .exec();
    if (data) {
      return 'ALREADY_EXIST';
    }
    updateCategoryDto.restaurant_id = new mongoose.Types.ObjectId(
      updateCategoryDto.restaurant_id,
    );
    updateCategoryDto.category_id = new mongoose.Types.ObjectId(
      updateCategoryDto.category_id,
    );
    data = await this.menuGroupModel
      .findOneAndUpdate(
        {
          _id: updateCategoryDto.category_id,
          restaurant_id: updateCategoryDto.restaurant_id,
        },
        {
          ...updateCategoryDto,
        },
        { new: true },
      )
      .exec();
    return data;
  }
  async remove(body) {
    return await this.menuGroupModel.deleteOne({
      "restaurant_id":new mongoose.Types.ObjectId(body.restaurant_id),
      "_id":new mongoose.Types.ObjectId(body.category_id),
      "name":{$neq:"complete_your_meal"}
    }).exec()
  }
  async updateStatus(body) {
    return await this.menuGroupModel.findOneAndUpdate(
      {
        restaurant_id: new mongoose.Types.ObjectId(body.restaurant_id),
        _id: new mongoose.Types.ObjectId(body.category_id),
      },
      {
        status: body.status,
      },
      {
        new: true,
      },
    );
  }
}
