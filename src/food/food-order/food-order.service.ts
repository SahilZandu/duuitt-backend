import { Injectable } from '@nestjs/common';
import { CreateFoodOrderDto } from './dto/create-food-order.dto';
import { UpdateFoodOrderDto } from './dto/update-food-order.dto';
import { _500_error, getObjectId } from 'src/common/utilities/500';
import { FoodOrder } from './entities/food-order.entity';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Cart } from '../cart/entities/cart.entity';
// import { DishCategory } from '../dish-category/entities/dish-category.entity';
// import { DishItem } from '../dish-items/entities/dish-item.entity';
import { Rider } from 'src/riders/entities/rider.schema';
@Injectable()
export class FoodOrderService {
  constructor(
    @InjectModel('FoodOrder') private readonly foodOrderModel: Model<FoodOrder>,
    @InjectModel('Cart') private readonly cartModel: Model<Cart>,
    @InjectModel('Rider') private readonly riderModel: Model<Rider>,
  ) {}
  async create(createFoodOrderDto: CreateFoodOrderDto, customer_id) {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();
    createFoodOrderDto.customer_id = getObjectId(customer_id);
    createFoodOrderDto.cart_id = getObjectId(createFoodOrderDto.cart_id);
    createFoodOrderDto.restaurant_id = getObjectId(
      createFoodOrderDto.restaurant_id,
    );
    createFoodOrderDto.cart_items.forEach((data, index) => {
      data.food_item_id = getObjectId(data.food_item_id);
      if (data.varient_id) {
        data.varient_id = getObjectId(data.varient_id);
      }
    });
    try {
      await session.commitTransaction();
      session.endSession();
      let data = new this.foodOrderModel({ ...createFoodOrderDto });
      let data2 = await data.save();
      await this.cartModel.findOneAndDelete({
        _id: getObjectId(createFoodOrderDto.cart_id),
      });
      return data2;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }
  async findAll() {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try {
      await session.commitTransaction();
      session.endSession();
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }

  async findOne(food_item_id) {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.foodOrderModel.findOne({
        _id: getObjectId(food_item_id),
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
  async getTrackingOrder(user_id) {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.foodOrderModel
        .aggregate([
          {
            $match: {
              $and: [
                { customer_id: getObjectId(user_id) }, // Convert restaurant_id to ObjectId
                { status: { $nin: ['declined', 'completed'] } }, // Exclude 'declined' and 'completed' statuses
              ],
            },
          },
          {
            $lookup: {
              from: 'restaurants',
              foreignField: '_id',
              localField: 'restaurant_id',
              as: 'restaurant',
            },
          },
          {
            $unwind: {
              path: '$restaurant',
              preserveNullAndEmptyArrays: true,
            },
          },
        ])
        .limit(10)
        .sort({ createdAt: -1 });

      await session.commitTransaction();
      session.endSession();
      return data;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }

  async update(updateFoodOrderDto: UpdateFoodOrderDto) {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.foodOrderModel.findOneAndUpdate(
        {
          _id: getObjectId(updateFoodOrderDto.food_order_id),
        },
        {
          $set: { ...updateFoodOrderDto },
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
  async remove(id: number) {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try {
      await session.commitTransaction();
      session.endSession();
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }
  async RepeatOrderList(customer_id) {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try {
      const result = await this.foodOrderModel.aggregate([
        {
          $match: {
            customer_id: getObjectId(customer_id),
          },
        },
        {
          $unwind: {
            path: '$orders', // Unwind the orders array to get individual orders
            preserveNullAndEmptyArrays: true,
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
            path: '$restaurant', // Ensure it's unwound correctly to access its data
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'customer-like-restaurant',
            let: {
              restaurant_id: '$restaurant._id',
              customer_id: getObjectId(customer_id),
            },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$customer_id', '$$customer_id'] }, // Match customer_id
                      { $eq: ['$restaurant_id', '$$restaurant_id'] },
                    ],
                  },
                },
              },
            ],
            as: 'likedRestaurant',
          },
        },
        {
          $addFields: {
            'restaurant.likedRestaurant': {
              $cond: {
                if: { $gt: [{ $size: '$likedRestaurant' }, 0] }, // If likedRestaurant array size > 0
                then: true, // If the customer has liked the restaurant
                else: false, // Otherwise, false
              },
            },
          },
        },
        {
          $unset: 'likedRestaurant', // Correct way to remove the array field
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
          $group: {
            _id: '$restaurant_id', // Group by restaurant_id
            orderCount: { $sum: 1 }, // Count the number of orders per restaurant
            orders: { $push: '$$ROOT' },
          },
        },
        {
          $match: {
            orderCount: { $gt: 1 },
          },
        },
        {
          $project: {
            _id: 1,
            orderCount: 1,
            orders: 1,
            restaurant: 1,
          },
        },
      ]);
      await session.commitTransaction();
      session.endSession();
      return result ? result[0] : null;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }
  async RecomendedOrder() {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try {
      await session.commitTransaction();
      session.endSession();

      let data = await this.foodOrderModel.aggregate([
        {
          $unwind: '$cart_items', // Unwind the cart_items array
        },
        {
          $group: {
            _id: '$cart_items.food_item_id', // Group by food_item_id
            count: { $sum: 1 }, // Count occurrences of each food_item_id
          },
        },
        {
          $sort: { count: -1 }, // Optional: Sort by count in descending order
        },
        {
          $lookup: {
            from: 'dish-item', // Collection name for food items
            localField: '_id', // _id here is cart_items.food_item_id
            foreignField: '_id', // Matching with the food item's _id
            as: 'item',
          },
        },
        {
          $unwind: '$item',
        },
        {
          $addFields: { 'item.quantity': 0 },
        },
        {
          $lookup: {
            from: 'restaurants',
            foreignField: '_id',
            localField: 'item.restaurant_id',
            as: 'restaurant',
          },
        },
        {
          $unwind: {
            path: '$restaurant',
            preserveNullAndEmptyArrays: true, // Optional
          },
        },
      ]);

      session.commitTransaction();
      session.endSession();
      return data;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }
  async OrderOfRestaurant(restaurant_id){
   const session=this.foodOrderModel.db.startSession();
   try{
    (await session).startTransaction();
     let data=await this.foodOrderModel.aggregate([
      {
        $match:{
          "restaurant_id":getObjectId(restaurant_id)
        }
      },
      {
        $lookup:{
          "from":"restaurants",
          "foreignField":"_id",
          "localField":"restaurant_id",
          "as":"restaurant"
        }
     },
     {
      $unwind: {
        path: '$restaurant',
        preserveNullAndEmptyArrays: true, // Optional
      },
    },
    {
      $lookup:{
        "from":"customers",
          "foreignField":"_id",
          "localField":"customer_id",
          "as":"customer"
      }
    },
    {
      $unwind: {
        path: '$customer',
        preserveNullAndEmptyArrays: true, // Optional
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
  ]);
     (await session).commitTransaction();
     return data;
   }
   catch(err){
     (await session).abortTransaction();
   }
   finally{
    (await session).endSession();
   }
  }
}
