import { Injectable } from '@nestjs/common';
import { CreateManuGroupDto } from './dto/craete-menu-group.dto';
import { UpdateManuGroupDtoDto } from './dto/update-menu-group.dto';
import { MenuGroup } from './entities/menu-group.entity';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { MenuFoodItemModule } from '../menu-food-item/manu-food-item.module';
@Injectable()
export class MenuGroupService {
  constructor(
    @InjectModel('MenuGroup') private readonly menuGroupModel: Model<MenuGroup>,
    @InjectModel('MenuFoodItem')
    private readonly menuFoodItemModel: Model<MenuFoodItemModule>,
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
      .sort({ _id: -1 }) // Descending order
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
        .sort({ _id: -1 }) // Descending order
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
  async remove(body: { restaurant_id: string; category_id: string }) {
    const query = {
      restaurant_id: new mongoose.Types.ObjectId(body.restaurant_id),
      _id: new mongoose.Types.ObjectId(body.category_id),
    };

    //   console.log('Delete query:', query);

    const deleteMenuItem = await this.menuFoodItemModel.findOneAndDelete({
      category_id: new mongoose.Types.ObjectId(body.category_id),
      restaurant_id: new mongoose.Types.ObjectId(body.restaurant_id),
    });
    // console.log('Delete menu item result:', deleteMenuItem);

    const result = await this.menuGroupModel.deleteOne(query).exec();
    //  console.log('Delete result:', result);
    return result;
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
