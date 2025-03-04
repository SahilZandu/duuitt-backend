import { Injectable, Inject } from '@nestjs/common';
import { CreateFoodOrderDto } from './dto/create-food-order.dto';
import { UpdateFoodOrderDto } from './dto/update-food-order.dto';
import { _500_error, getObjectId } from 'src/common/utilities/500';
import { FoodOrder } from './entities/food-order.entity';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Cart } from '../cart/entities/cart.entity';
import { RiderAvailableDto } from 'src/riders/dto/rider-availability.dto';
import { LocationGateway } from 'src/common/utilities/locationGateway';
import { Customer } from 'src/customer/schemas/customer.schema';
// import { DishCategory } from '../dish-category/entities/dish-category.entity';
// import { DishItem } from '../dish-items/entities/dish-item.entity';
import { Rider } from 'src/riders/entities/rider.schema';
import { RidersService } from 'src/riders/riders.service';
@Injectable()
export class FoodOrderService {
  constructor(
    @Inject('FIREBASE_CUSTOMER') private readonly firebaseCustomer,
    @Inject('FIREBASE_RIDER') private readonly firebaseRider,
    @InjectModel('FoodOrder') private readonly foodOrderModel: Model<FoodOrder>,
    @InjectModel('Cart') private readonly cartModel: Model<Cart>,
    @InjectModel('Rider') private readonly riderModel: Model<Rider>,
    @InjectModel('Customer') private readonly customerModel: Model<Customer>,
    private readonly riderService: RidersService,
    private readonly location: LocationGateway,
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
  async OrderOfRestaurant(restaurant_id) {
    const session = this.foodOrderModel.db.startSession();
    try {
      (await session).startTransaction();
      let data = await this.foodOrderModel.aggregate([
        {
          $match: {
            restaurant_id: getObjectId(restaurant_id),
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
            preserveNullAndEmptyArrays: true, // Optional
          },
        },
        {
          $lookup: {
            from: 'customers',
            foreignField: '_id',
            localField: 'customer_id',
            as: 'customer',
          },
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
    } catch (err) {
      (await session).abortTransaction();
    } finally {
      (await session).endSession();
    }
  }
  /*****Rider accepted the order **** */
  async riderAcceptOrder(riderAcceptOrderDto, rider) {
    let rinfo = await this.riderService.getLoggedInRiderInfo(rider.id);
    if (rinfo.availability_status != 'available' || rinfo.is_online == false) {
      return 'UNAVAILABLE';
    }

    let u = await this.foodOrderModel.findOneAndUpdate(
      {
        _id: getObjectId(riderAcceptOrderDto.food_order_id),
        status: 'find-rider',
      },
      {
        $set: {
          rider_id: getObjectId(rider.id),
          status: 'accepted',
        },
      },
      {
        new: true,
      },
    );
    if (!u) {
      return 'ALREADY_ACCEPTED';
    }
    this.location.server.emit('remove-tracking-id', {
      user_id: u.rider_id,
      order_id: u._id,
    });
    let riderAvailableDto = new RiderAvailableDto();
    riderAvailableDto.availability_status = 'occupied';
    let rider_data = await this.riderService.updateRiderAvailability(
      riderAvailableDto,
      rider.id,
    );
    let data = await this.foodOrderModel.aggregate([
      {
        $match: {
          _id: getObjectId(riderAcceptOrderDto.parcel_id),
        },
      },
      {
        $lookup: {
          from: 'riders',
          localField: 'rider_id',
          foreignField: '_id',
          as: 'rider',
        },
      },
      {
        $lookup: {
          from: 'customers',
          localField: 'customer_id',
          foreignField: '_id',
          as: 'customer',
        },
      },
      {
        $unwind: {
          path: '$rider',
          preserveNullAndEmptyArrays: true, // Optional: keep parcels with no matching riders
        },
      },
      {
        $unwind: {
          path: '$customer',
          preserveNullAndEmptyArrays: true, // Optional: keep parcels with no matching riders
        },
      },
      {
        $project: {
          _id: 1,
          customer_id: 1,
          rider_id: 1,
          sender_address: 1,
          receiver_address: 1,
          billing_detail: 1,
          weight: 1,
          type: 1,
          order_type: 1,
          payment_mode: 1,
          status: 1,
          total_amount: 1,
          distance: 1,
          parcel_otp: 1,
          secure: 1,
          rider: {
            _id: '$rider._id',
            name: '$rider.name',
            email: '$rider.email',
            phone: '$rider.phone',
            availability_status: '$rider.availability_status',
            profile_pic: '$rider.profile_pic',
            geo_location: '$rider.current_location',
            vehicle_info: '$rider.vehicle_info',
          },
          customer: {
            _id: '$customer._id',
            name: '$customer.name',
            email: '$customer.email',
            phone: '$customer.phone',
            profile_pic: '$customer.profile_pic',
            geo_location: '$customer.current_location',
          },
        },
      },
    ]);
    let data2 = await this.customerModel.findOne({
      _id: getObjectId(data[0].customer_id),
    });
    // console.log({...data[0],route:"searchingRide"})

    let ndata = data[0];
    ndata.route = 'searchingRide';
    let message = {
      notification: {
        title: 'Order accepted',
        body: 'Your order is accepted',
      },
      data: {
        notification_data: JSON.stringify(ndata),
        route: 'searchingRide',
      },
      token: data2.fcm_token,
      android: {
        priority: 'high',
      },
      apns: {
        headers: {
          'apns-priority': '10',
        },
        payload: {
          aps: {
            alert: {
              title: 'Order accepted',
              body: 'Your order is accepted',
            },
            'content-available': 1,
          },
        },
      },
    };
    //     console.log(message)
    await this.firebaseCustomer.messaging().send(message);
    return data ? data[0] : u;
  }
}
