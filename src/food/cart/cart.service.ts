import { Injectable } from '@nestjs/common';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Cart } from './entities/cart.entity';
import { Model } from 'mongoose';
import { getObjectId } from 'src/common/utilities/500';
import { DishItem } from '../dish-items/entities/dish-item.entity';

@Injectable()
export class CartService {
  constructor(
    @InjectModel('Cart') private readonly cartModel: Model<Cart>,
    @InjectModel('DishItem') private readonly dishItemModel: Model<DishItem>,
  ) {}

  async create(createCartDto: CreateCartDto, user_id: string) {
    console.log(user_id);
    createCartDto.restaurant_id = getObjectId(createCartDto.restaurant_id);
    createCartDto.user_id = getObjectId(user_id);
    const cart = await this.cartModel
      .findOne({
        user_id: createCartDto.user_id,
        restaurant_id: createCartDto.restaurant_id,
      })
      .exec();
    if (cart) {
      return { key: 'CART_ALREADY_EXISTS' };
    }
    if (!createCartDto.cart_items || createCartDto.cart_items.length === 0) {
      return { key: 'EMPTY_CART' };
    }
    let itemTotal = 0;
    createCartDto.cart_items.forEach((item, index) => {
      itemTotal =
        (itemTotal +
          (Number(item.food_item_price) +
            (item.varient_price ? Number(item.varient_price) : 0) +
            (item.add_on_amount ? Number(item.add_on_amount) : 0))) *
        Number(item.quantity);
      itemTotal = Number(itemTotal);
      createCartDto.cart_items[index].food_item_id = getObjectId(
        createCartDto.cart_items[index].food_item_id,
      );
    });
    let expired = [];
    for (const item of createCartDto.cart_items) {
      let data = await this.dishItemModel.findOne({
        _id: item.food_item_id,
        in_stock: true,
        status: true,
      });
      if (!data) {
        expired.push(item.food_item_id);
      }
    }
    if (expired && expired.length > 0) {
      return {
        key: 'EXPIRED_ITEMS',
        expired_items: expired,
      };
    }
    createCartDto.sub_total = itemTotal;
    createCartDto.grand_total = itemTotal;
    let data = new this.cartModel({ ...createCartDto });
    return await data.save();
  }

  findAll() {
    return `This action returns all cart`;
  }

  async findOne(user_id: string) {
    let data = await this.cartModel.aggregate([
      {
        $match: {
          user_id: getObjectId(user_id),
        },
      },
      {
        $lookup: {
          from: 'dish-item',
          localField: 'cart_items.food_item_id',
          foreignField: '_id',
          as: 'food_item',
        },
      },
      {
        $lookup: {
          from: 'restaurants',
          localField: 'restaurant_id',
          foreignField: '_id',
          as: 'restaurant',
        },
      },
      {
        $unwind: {
          path: '$restaurant',
          preserveNullAndEmptyArrays: true,
        },
      },
      // {
      //   $addFields: {
      //     food_item: {
      //       $map: {
      //         input: '$food_item',
      //         as: 'item',
      //         in: {
      //           $mergeObjects: [
      //             '$$item',
      //             {
      //               addon: {
      //                 $filter: {
      //                   input: '$$item.addon',
      //                   as: 'addon',
      //                   cond: {
      //                     $in: ['$$addon.name', { $ifNull: ['$$item.selected_add_on', []] }],
      //                   },
      //                 },
      //               },
      //             },
      //           ],
      //         },
      //       },
      //     },
      //   },
      // },
    ]);
    console.log(data);
    if (data && data[0]) {
      let food = data[0].food_item;
      data[0].food_item = [];
      for (let i = 0; i < data[0].cart_items.length; i++) {
        for (let j = 0; j < food.length; j++) {
          if (
            data[0].cart_items[i].food_item_id.toString() ==
            food[j]._id.toString()
          ) {
            food[j].quantity = data[0].cart_items[i].quantity;
            data[0].food_item.push(food[j]);
            break;
          }
        }
      }
    }
    return data ? data[0] : null;
  }

  async update(updateCartDto: UpdateCartDto) {
    if (updateCartDto.cart_items.length < 1) {
      let cart = await this.cartModel
        .findOneAndDelete({ _id: getObjectId(updateCartDto.cart_id) })
        .exec();
      if (cart) {
        return 'CART_DELETED';
      }
    }
    let itemTotal = 0;
    for (const item of updateCartDto.cart_items) {
      itemTotal +=
        (Number(item.food_item_price) +
          (item.varient_price ? Number(item.varient_price) : 0) +
          (item.add_on_amount ? Number(item.add_on_amount) : 0)) *
        Number(item.quantity);
      item.food_item_id = getObjectId(item.food_item_id);

      // Update the selected_add_on in the DishItem schema
      await this.dishItemModel
        .findByIdAndUpdate(item.food_item_id, {
          $set: { selected_add_on: item.selected_add_on || [] },
        })
        .exec();
    }
    itemTotal = Number(itemTotal);
    updateCartDto.sub_total = itemTotal;
    updateCartDto.grand_total = itemTotal;
    return await this.cartModel
      .findOneAndUpdate(
        {
          restaurant_id: getObjectId(updateCartDto.restaurant_id),
          _id: getObjectId(updateCartDto.cart_id),
        },
        {
          $set: { ...updateCartDto },
        },
        {
          new: true,
        },
      )
      .exec();
  }

  async remove(cart_id: string) {
    return await this.cartModel
      .findOneAndDelete({ _id: getObjectId(cart_id) })
      .exec();
  }
}
