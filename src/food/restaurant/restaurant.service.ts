import { Injectable } from '@nestjs/common';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { Restaurant } from './entities/restaurant.entity';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { Vendor } from '../vendor/entities/vendor.schema';
import {
  getObjectId,
  transformSpecifiedTimings,
  vendorWithRestaurant,
} from 'src/common/utilities/500';
import { CustomerLikeRestaurant } from './entities/curtomer-like-restaurant';
import { FoodItem } from '../food-item/entities/food-item.entity';
import { DishItem } from '../dish-items/entities/dish-item.entity';
import { DishCategory } from '../dish-category/entities/dish-category.entity';
import { MenuGroup } from '../menu-group/entities/menu-group.entity';
import { MenuFoodItem } from '../menu-food-item/entities/menu-food-item.entity';

@Injectable()
export class RestaurantService {
  constructor(
    @InjectModel('Restaurant')
    private readonly restaurantModel: Model<Restaurant>,
    @InjectModel('Vendor') private readonly vendorModel: Model<Vendor>,
    @InjectModel('CustomerLikeRestaurant')
    private readonly customerLikeRestaurantModel: Model<CustomerLikeRestaurant>,
    @InjectModel('FoodItem') private readonly foodItemModel: Model<FoodItem>,
    @InjectModel('DishItem') private readonly dishItemModel: Model<DishItem>,
    @InjectModel('DishCategory')
    private readonly dishCategoryModel: Model<DishCategory>,
    @InjectModel('MenuGroup') private readonly menuGroupModel: Model<MenuGroup>,
    @InjectModel('MenuFoodItem')
    private readonly menuFoodItemModel: Model<MenuFoodItem>,
    @InjectModel('FoodOrder')
    private readonly foodOrderModel: Model<any>, // Add this line
  ) {}
  async create(createRestaurantDto: CreateRestaurantDto, user_id) {
    createRestaurantDto.vendor_id = new mongoose.Types.ObjectId(user_id);
    let data = await this.restaurantModel
      .findOne({
        $expr: {
          $or: [
            { name: createRestaurantDto.name },
            { phone: createRestaurantDto.phone },
            { email: createRestaurantDto.email },
          ],
        },
      })
      .exec();
    if (data) {
      return 'ALREADY_EXIST';
    }
    const createdRestaurant = new this.restaurantModel(createRestaurantDto);
    return createdRestaurant.save();
  }

  async updateRestaurantOnlineStatus(vendor_id, body) {
    await this.restaurantModel.findOneAndUpdate(
      {
        _id: getObjectId(body.restaurant_id),
        vendor_id: getObjectId(vendor_id),
      },
      {
        $set: {
          is_online: body.is_online,
          reason_to_offline: body.reason_to_offline,
        },
      },
      {
        $new: true,
      },
    );
    return await vendorWithRestaurant(this.vendorModel, vendor_id);
  }
  async findAll(body, customer_id) {
    let geonear = {
      $geoNear: {
        near: {
          type: 'Point',
          coordinates: [
            body.near_by ? body.near_by.lng : 0,
            body.near_by ? body.near_by.lat : 0,
          ],
        }, // Customer's location (longitude, latitude)
        distanceField: 'dist.calculated', // Store the distance in 'dist.calculated'
        maxDistance: 10000, // Max distance to filter restaurants (in meters)
        includeLocs: 'dist.location', // Optionally include location data in result
        spherical: true, // Use spherical calculation for distance
      },
    };
    let match = {
      $match: {
        // Filter for veg/non-veg
        veg_non_veg: body.veg_non_veg || { $exists: true },
      },
    };
    let lookup = {
      $lookup: {
        from: 'vendors', // Name of the Vendor collection
        localField: 'vendor_id', // Field in Restaurant collection
        foreignField: '_id', // Field in Vendor collection
        as: 'vendor', // Alias for the joined data
      },
    };
    let unwind = {
      $unwind: {
        path: '$vendor',
        preserveNullAndEmptyArrays: true, // Keeps restaurants without a vendor
      },
    };
    let likedRestaurant = {
      $lookup: {
        from: 'customer-like-restaurant',
        let: { restaurant_id: '$_id', customer_id: getObjectId(customer_id) },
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
    };
    let sort = {
      $sort: { createdAt: -1 }, // Sorting by creation time
    };
    let addLikedFlag = {
      $addFields: {
        likedRestaurant: {
          $cond: {
            if: { $gt: [{ $size: '$likedRestaurant' }, 0] }, // If likedRestaurant array size > 0
            then: true, // If the customer has liked the restaurant
            else: false, // Otherwise, false
          },
        },
      },
    };
    let arr = [];
    if (body.near_by) {
      arr.push(geonear);
    }
    if (body.veg_non_veg) {
      arr.push(match);
    }
    let projectDistance = {
      $addFields: {
        distanceInKm: { $divide: ['$dist.calculated', 1000] }, // Convert distance from meters to kilometers
      },
    };

    let calculateTime = {
      $addFields: {
        timeInHours: {
          // Calculate time in hours (Speed is 60 km/h)
          $divide: ['$distanceInKm', 60], // Time = Distance / Speed (60 km/h)
        },
      },
    };
    arr.push(lookup);
    arr.push(unwind);
    arr.push(likedRestaurant);
    arr.push(addLikedFlag);
    arr.push(projectDistance); // Add this stage to extract 'calculated' distance and convert to km
    arr.push(calculateTime);
    arr.push(sort);

    return await this.restaurantModel.aggregate(arr);
  }

  async findOne(restaurant_id) {
    return await this.restaurantModel
      .aggregate([
        {
          $match: {
            _id: getObjectId(restaurant_id),
          },
        },
        {
          $lookup: {
            from: 'vendors',
            localField: 'vendor_id',
            foreignField: '_id',
            as: 'vendor',
          },
        },
        {
          $unwind: {
            path: '$vendor', // The field containing the array to unwind
            preserveNullAndEmptyArrays: true, // Optional: Whether to preserve documents with null or empty arrays
          },
        },
      ])
      .exec();
  }
  async update(updateRestaurantDto: UpdateRestaurantDto, user_id) {
    updateRestaurantDto.vendor_id = getObjectId(user_id);
    updateRestaurantDto.restaurant_id = getObjectId(
      updateRestaurantDto.restaurant_id,
    );
    let data = await this.restaurantModel
      .findOne({
        $and: [
          {
            $or: [
              { name: updateRestaurantDto.name },
              { phone: updateRestaurantDto.phone },
              { email: updateRestaurantDto.email },
            ],
          },
          { _id: { $ne: updateRestaurantDto.restaurant_id } },
        ],
      })
      .exec();
    if (data) {
      return 'ALREADY_EXIST';
    }
    if (updateRestaurantDto.location) {
      updateRestaurantDto.location = JSON.parse(
        updateRestaurantDto.location.toString(),
      );
    }
    const { restaurant_id, vendor_id, ...updateFields } = updateRestaurantDto;

    let x = await this.restaurantModel.findOneAndUpdate(
      {
        _id: updateRestaurantDto.restaurant_id,
        vendor_id: updateRestaurantDto.vendor_id,
      },
      {
        $set: { ...updateFields },
      },
      {
        new: true,
      },
    );

    let freshdata = await this.vendorModel.aggregate([
      {
        $match: { _id: getObjectId(user_id) }, // Match by order _id
      },
      {
        $lookup: {
          from: 'restaurants',
          localField: '_id',
          foreignField: 'vendor_id',
          as: 'restaurant',
        },
      },
      {
        $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true }, // Flatten the restaurant array
      },
      {
        $limit: 10, // Limit to one restaurant
      },
    ]);

    return freshdata[0];
  }

  remove(id: number) {
    return `This action removes a #${id} restaurant`;
  }
  async addRestaurantTimings(
    restaurantId: string,
    newTimings: any,
    vendor_id: any,
  ) {
    // Fetch the existing restaurant timings
    let restaurant = await this.restaurantModel
      .findById(getObjectId(restaurantId))
      .exec();

    if (!restaurant) {
      throw new Error('Restaurant not found');
    }
    if (newTimings.is_all_day) {
      if (
        this.doTimeSlotsOverlap(
          restaurant.timings.all_days.timings,
          newTimings.all_days.timings,
        )
      ) {
        return 'OVERLAP_FOUND';
      }
    } else {
      for (const day of Object.keys(newTimings.specified)) {
        //  console.log("before ----",restaurant.timings?.specified[day])
        const newSlots = newTimings.specified[day]?.timings;
        const existingSlots = restaurant.timings?.specified[day]?.timings || [];

        if (this.doTimeSlotsOverlap(existingSlots, newSlots)) {
          return 'OVERLAP_FOUND';
        }
      }
    }
    restaurant.timings = newTimings;
    restaurant = transformSpecifiedTimings(restaurant);

    await restaurant.save();
    const data = await this.vendorModel.aggregate([
      {
        $match: { "_id": getObjectId(vendor_id) }, // Match by order _id
      },
      {
        $lookup: {
          from: 'restaurants',
          localField: 'vendor_id',
          foreignField: '_id',
          as: 'restaurant',
        },
      },
      {
        $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true }, // Flatten the restaurant array
      },
      {
        $limit: 10, // Limit to one restaurant
      },
    ]);

    return data ? data[0]:{};
  }
  async updateRestaurantTimings(data, vendor_id) {
    const query = { _id: getObjectId(data.restaurant_id) };
    const restaurant = await this.restaurantModel.findById(query._id).lean();

    if (data.is_all_day && data.day_of_week === 0) {
      const existingSlots = restaurant.timings.all_days.timings;
      //const overlap = this.doTimeSlotsOverlap(existingSlots, [data.item]);
      // if (overlap) {
      //   return "OVERLAP_FOUND";
      // }
      const update = {
        $set: {
          [`timings.all_days.timings.${data.index}`]: data.item, // Update specific index
        },
      };

      await this.restaurantModel.updateOne(query, update);
    }
    // If is_all_day is false and day_of_week is not 0
    else if (!data.is_all_day && data.day_of_week !== 0) {
      const existingSlots =
        restaurant.timings.specified[data.day_of_week].timings;
      // const overlap = this.doTimeSlotsOverlap(existingSlots, [data.item]);
      //   if (overlap) {
      //     return "OVERLAP_FOUND";
      //   }
      const update = {
        $set: {
          [`timings.specified.${data.day_of_week - 1}.timings.${data.index}`]:
            data.item,
        },
      };
      await this.restaurantModel.updateOne(query, update);
    }

    data = await this.vendorModel.aggregate([
      {
        $match: { _id: getObjectId(vendor_id) }, // Match by order _id
      },
      {
        $lookup: {
          from: 'restaurants',
          localField: '_id',
          foreignField: 'vendor_id',
          as: 'restaurant',
        },
      },
      {
        $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true }, // Flatten the restaurant array
      },
      {
        $limit: 10, // Limit to one restaurant
      },
    ]);

    return data[0];
  }
  async deleteRestaurantTimings(data, vendor_id) {
    const query = { _id: getObjectId(data.restaurant_id) };
    const restaurant = await this.restaurantModel.findById(query._id).lean();
    if (data.is_all_day && data.day_of_week === 0) {
      if (restaurant.timings?.all_days?.timings) {
        if (restaurant.timings.all_days.timings[data.index]) {
          restaurant.timings.all_days.timings.splice(data.index, 1);
          const update = {
            $set: {
              'timings.all_days.timings': restaurant.timings.all_days.timings,
            },
          };
          await this.restaurantModel.updateOne(query, update);
        }
      }
    } else if (!data.is_all_day && data.day_of_week !== 0) {
      if (restaurant.timings?.specified?.[data.day_of_week]?.timings) {
        if (
          restaurant.timings.specified[data.day_of_week - 1].timings[data.index]
        ) {
          restaurant.timings.specified[data.day_of_week - 1].timings.splice(
            data.index,
            1,
          );
          const update = {
            $set: {
              [`timings.specified.${data.day_of_week - 1}.timings`]:
                restaurant.timings.specified[data.day_of_week - 1].timings,
            },
          };
          await this.restaurantModel.updateOne(query, update);
        }
      }
    }
    let freshdata = await this.vendorModel.aggregate([
      {
        $match: { _id: getObjectId(vendor_id) }, // Match by order _id
      },
      {
        $lookup: {
          from: 'restaurants',
          localField: '_id',
          foreignField: 'vendor_id',
          as: 'restaurant',
        },
      },
      {
        $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true }, // Flatten the restaurant array
      },
      {
        $limit: 10, // Limit to one restaurant
      },
    ]);
    return freshdata[0];
  }
  async updateOnlineStatusOfSpecifiedDay(body, vendor_id) {
    await this.restaurantModel.findOneAndUpdate(
      {
        _id: getObjectId(body.restaurant_id),
      },
      {
        $set: {
          [`timings.specified.${body.day - 1}.outlet_status`]: body.status, // Update the outlet_status at the specified index
        },
      },
    );
    return await vendorWithRestaurant(this.vendorModel, vendor_id);
  }

  doTimeSlotsOverlap(existingSlots, newSlots): boolean {
    let test = false;
    for (const newSlot of newSlots) {
      for (const existingSlot of existingSlots) {
        const newStart = new Date(`1970-01-01T${newSlot.open_times}:00Z`); // Adding "Z" for UTC time
        const newEnd = new Date(`1970-01-01T${newSlot.close_time}:00Z`);
        const existingStart = new Date(
          `1970-01-01T${existingSlot.open_times}:00Z`,
        );
        const existingEnd = new Date(
          `1970-01-01T${existingSlot.close_time}:00Z`,
        );
        console.log(
          newStart.getTime(),
          existingStart.getTime(),
          newEnd.getTime(),
          existingEnd.getTime(),
        );
        if (
          newStart.getTime() == existingStart.getTime() &&
          newEnd.getTime() == existingEnd.getTime()
        ) {
          test = true;
        } else {
          if (
            newStart.getTime() < existingEnd.getTime() &&
            newEnd.getTime() > existingStart.getTime()
          ) {
            return true; // Overlap found
          }
        }
      }
    }
    return false; // No overlap
  }
  async addExtraAssets(updateRestaurantDto, vendor_id) {
    await this.restaurantModel.findOneAndUpdate(
      {
        // "_id":updateRestaurantDto.restaurant_id,
        // "vendor_id":updateRestaurantDto.vendor_id
      },
      {
        ...updateRestaurantDto,
      },
      {
        new: true,
      },
    );
    return await vendorWithRestaurant(this.vendorModel, vendor_id);
  }
  async customerLikeDislikeCustomer(restaurant_id, is_like, customer_id) {
    if (is_like) {
      return await this.customerLikeRestaurantModel.findOneAndUpdate(
        {
          restaurant_id: getObjectId(restaurant_id),
          customer_id: getObjectId(customer_id),
        },
        {
          $set: {
            restaurant_id: getObjectId(restaurant_id),
            customer_id: getObjectId(customer_id),
          },
        },
        {
          new: true,
          upsert: true,
        },
      );
    }

    return await this.customerLikeRestaurantModel.deleteOne({
      restaurant_id: getObjectId(restaurant_id),
      customer_id: getObjectId(customer_id),
    });
  }
  async customerLikedRestaurants(customer_id) {
    return await this.customerLikeRestaurantModel.aggregate([
      {
        $match: {
          customer_id: getObjectId(customer_id),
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
          includeArrayIndex: 'arrayIndex',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          'restaurant.likedRestaurant': true, // Adding a new field to the document
        },
      },
    ]);
  }
  async itemList(body, customer_id) {
    return await this.dishCategoryModel
      .aggregate([
        {
          $match: {
            $expr: {
              $eq: [
                { $replaceAll: { input: '$name', find: ' ', replacement: '' } }, // Remove spaces from the field
                body.dish_name.replace(/\s+/g, ''), // Remove spaces from the input dish_name using JavaScript
              ],
            },
          },
        },
        {
          $lookup: {
            from: 'dish-item', // The name of the restaurants collection
            localField: '_id', // Field in the foodCategoryModel collection
            foreignField: 'dish_category_id', // Field in the restaurants collection
            as: 'dish-item', // Output the matching documents in the "restaurant" array
          },
        },
        {
          $unwind: { path: '$dish-item', preserveNullAndEmptyArrays: true }, // Unwind comments if they exist
        },
        {
          $lookup: {
            from: 'restaurants',
            localField: 'dish-item.restaurant_id',
            foreignField: '_id',
            as: 'restaurant',
          },
        },
        {
          $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true }, // Flatten the restaurant array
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
          $sort: { createdAt: -1 }, // Sorting by creation time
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
          $project: {
            name: 1, // Include the dish category name
            'dish-items': 1, // Include the dish-items (even if they are empty or null)
            restaurant: 1, // Include restaurant name if available,
            likedRestaurant: 1,
          },
        },

        {
          $limit: 1, // Limit to only the first result to stop after the first category is found
        },
      ])
      .exec();
  }
  async menuItemsUnderGroup(restaurant_id) {
    //return await this.menuFoodItemModel.find().exec()
    return await this.menuFoodItemModel.aggregate([
      {
        $match: {
          restaurant_id: getObjectId(restaurant_id),
        },
      },
      {
        $lookup: {
          from: 'menu-group',
          localField: 'category_id',
          foreignField: '_id',
          as: 'Menu',
        },
      },
    ]);
  }

  /**
   * Fetches the latest order or offer for each restaurant within the last 5 minutes
   * @returns Latest order/offer per restaurant
   */
  async getLatestRestaurantOrders(restaurant_id) {
    try {
      // Calculate timestamp for 5 minutes ago
      const fiveMinutesAgo = new Date();
      fiveMinutesAgo.setMinutes(fiveMinutesAgo.getMinutes() - 5);

      // Query the food orders to get the most recent one per restaurant
      const latestOrdersPerRestaurant = await this.foodOrderModel.aggregate([
        {
          // Filter orders created in the last 5 minutes
          $match: {
            createdAt: { $gte: fiveMinutesAgo },
            _id: restaurant_id,
          },
        },
        {
          // Sort by creation time, newest first
          $sort: { createdAt: -1 },
        },
        {
          $group: {
            _id: '$restaurant_id', // Group by restaurant
            latestOrder: { $first: '$$ROOT' }, // Take only the first (most recent) order
          },
        },
        {
          // Lookup restaurant details
          $lookup: {
            from: 'restaurants',
            localField: '_id',
            foreignField: '_id',
            as: 'restaurant_details',
          },
        },
        {
          $unwind: {
            path: '$restaurant_details',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          // Format the result
          $project: {
            _id: 1,
            restaurant: '$restaurant_details',
            order: '$latestOrder',
            order_id: '$latestOrder._id',
            order_time: '$latestOrder.createdAt',
            order_status: '$latestOrder.status',
            amount: '$latestOrder.grand_total',
            items_count: {
              $size: { $ifNull: ['$latestOrder.cart_items', []] },
            },
          },
        },
      ]);

      return {
        timestamp: new Date(),
        count: latestOrdersPerRestaurant.length,
        data: latestOrdersPerRestaurant,
      };
    } catch (error) {
      console.error('Error fetching latest restaurant offers:', error);
      throw new Error('Failed to fetch latest restaurant offers');
    }
  }
}
