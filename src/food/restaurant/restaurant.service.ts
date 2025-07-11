import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
import { Types } from 'mongoose';
import * as fs from 'fs';
import * as path from 'path';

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
  // async findAll(body, customer_id) {
  //   let geonear = {
  //     $geoNear: {
  //       near: {
  //         type: 'Point',
  //         coordinates: [
  //           body.near_by ? body.near_by.lng : 0,
  //           body.near_by ? body.near_by.lat : 0,
  //         ],
  //       }, // Customer's location (longitude, latitude)
  //       distanceField: 'dist.calculated', // Store the distance in 'dist.calculated'
  //       maxDistance: 10000, // Max distance to filter restaurants (in meters)
  //       includeLocs: 'dist.location', // Optionally include location data in result
  //       spherical: true, // Use spherical calculation for distance
  //     },
  //   };
  //   let match = {
  //     $match: {
  //       // Filter for veg/non-veg
  //       veg_non_veg: body.veg_non_veg || { $exists: true },
  //     },
  //   };
  //   let lookup = {
  //     $lookup: {
  //       from: 'vendors', // Name of the Vendor collection
  //       localField: 'vendor_id', // Field in Restaurant collection
  //       foreignField: '_id', // Field in Vendor collection
  //       as: 'vendor', // Alias for the joined data
  //     },
  //   };
  //   let unwind = {
  //     $unwind: {
  //       path: '$vendor',
  //       preserveNullAndEmptyArrays: true, // Keeps restaurants without a vendor
  //     },
  //   };
  //   let likedRestaurant = {
  //     $lookup: {
  //       from: 'customer-like-restaurant',
  //       let: { restaurant_id: '$_id', customer_id: getObjectId(customer_id) },
  //       pipeline: [
  //         {
  //           $match: {
  //             $expr: {
  //               $and: [
  //                 { $eq: ['$customer_id', '$$customer_id'] }, // Match customer_id
  //                 { $eq: ['$restaurant_id', '$$restaurant_id'] },
  //               ],
  //             },
  //           },
  //         },
  //       ],
  //       as: 'likedRestaurant',
  //     },
  //   };
  //   let sort = {
  //     $sort: { createdAt: -1 }, // Sorting by creation time
  //   };
  //   let addLikedFlag = {
  //     $addFields: {
  //       likedRestaurant: {
  //         $cond: {
  //           if: { $gt: [{ $size: '$likedRestaurant' }, 0] }, // If likedRestaurant array size > 0
  //           then: true, // If the customer has liked the restaurant
  //           else: false, // Otherwise, false
  //         },
  //       },
  //     },
  //   };
  //   let arr = [];
  //   if (body.near_by) {
  //     arr.push(geonear);
  //   }
  //   if (body.veg_non_veg) {
  //     arr.push(match);
  //   }
  //   let projectDistance = {
  //     $addFields: {
  //       distanceInKm: { $divide: ['$dist.calculated', 1000] }, // Convert distance from meters to kilometers
  //     },
  //   };

  //   let calculateTime = {
  //     $addFields: {
  //       timeInHours: {
  //         // Calculate time in hours (Speed is 60 km/h)
  //         $divide: ['$distanceInKm', 60], // Time = Distance / Speed (60 km/h)
  //       },
  //     },
  //   };
  //   arr.push(lookup);
  //   arr.push(unwind);
  //   arr.push(likedRestaurant);
  //   arr.push(addLikedFlag);
  //   arr.push(projectDistance); // Add this stage to extract 'calculated' distance and convert to km
  //   arr.push(calculateTime);
  //   arr.push(sort);

  //   return await this.restaurantModel.aggregate(arr);
  // }
  async findAll(body, customer_id, type) {
    // console.log(type, 'this is the nodu');
    if (type === 'admin') {
      return await this.restaurantModel.find(); // Return all restaurants for admin without any pipeline
    }
    let geonear = {
      $geoNear: {
        near: {
          type: 'Point',
          coordinates: [
            body.near_by ? body.near_by.lng : 0,
            body.near_by ? body.near_by.lat : 0,
          ],
        },
        distanceField: 'dist.calculated',
        maxDistance: 10000,
        includeLocs: 'dist.location',
        spherical: true,
      },
    };

    let match = {
      $match: {
        veg_non_veg: body.veg_non_veg || { $exists: true },
        is_online: true, // Filter only online restaurants
      },
    };

    let lookup = {
      $lookup: {
        from: 'vendors',
        localField: 'vendor_id',
        foreignField: '_id',
        as: 'vendor',
      },
    };

    let unwind = {
      $unwind: {
        path: '$vendor',
        preserveNullAndEmptyArrays: false, // We want only restaurants with vendors matching conditions below
      },
    };

    // Match vendors with all the required conditions
    let vendorMatch = {
      $match: {
        'vendor.is_deleted': false,
        'vendor.is_kyc_completed': true,
        'vendor.is_active': true,

        'vendor.bank_detail.status': 'approved',
        'vendor.fssai_detail.status': 'approved',
        'vendor.gstn_detail.status': 'approved',
        'vendor.pan_detail.status': 'approved',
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
                  { $eq: ['$customer_id', '$$customer_id'] },
                  { $eq: ['$restaurant_id', '$$restaurant_id'] },
                ],
              },
            },
          },
        ],
        as: 'likedRestaurant',
      },
    };

    let addLikedFlag = {
      $addFields: {
        likedRestaurant: {
          $cond: {
            if: { $gt: [{ $size: '$likedRestaurant' }, 0] },
            then: true,
            else: false,
          },
        },
      },
    };

    let projectDistance = {
      $addFields: {
        distanceInKm: { $divide: ['$dist.calculated', 1000] },
      },
    };

    let calculateTime = {
      $addFields: {
        timeInHours: {
          $divide: ['$distanceInKm', 60],
        },
      },
    };

    let sort = {
      $sort: { createdAt: -1 },
    };

    let pipeline = [];

    if (body.near_by) {
      pipeline.push(geonear);
    }
    pipeline.push(match);
    pipeline.push(lookup);
    pipeline.push(unwind);
    pipeline.push(vendorMatch); // Apply vendor conditions after unwind

    pipeline.push(likedRestaurant);
    pipeline.push(addLikedFlag);
    pipeline.push(projectDistance);
    pipeline.push(calculateTime);
    pipeline.push(sort);

    return await this.restaurantModel.aggregate(pipeline);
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
  // async update(updateRestaurantDto: UpdateRestaurantDto, user_id) {
  //   updateRestaurantDto.vendor_id = getObjectId(user_id);
  //   updateRestaurantDto.restaurant_id = getObjectId(
  //     updateRestaurantDto.restaurant_id,
  //   );
  //   // let data = await this.restaurantModel
  //   //   .findOne({
  //   //     $and: [
  //   //       {
  //   //         $or: [
  //   //           { name: updateRestaurantDto.name },
  //   //           { phone: updateRestaurantDto.phone },
  //   //           { email: updateRestaurantDto.email },
  //   //         ],
  //   //       },
  //   //       { _id: { $ne: updateRestaurantDto.restaurant_id } },
  //   //     ],
  //   //   })
  //   //   .exec();
  //   // if (data) {
  //   //   return 'ALREADY_EXIST';
  //   // }
  //   // ✅ NEW: Check for duplicate name, phone, or email in other restaurants (excluding the current one)
  //   const duplicate = await this.restaurantModel
  //     .findOne({
  //       $and: [
  //         {
  //           $or: [
  //             { name: updateRestaurantDto.name },
  //             { phone: updateRestaurantDto.phone },
  //             { email: updateRestaurantDto.email },
  //           ],
  //         },
  //         { _id: { $ne: updateRestaurantDto.restaurant_id } }, // Exclude the current restaurant ID
  //       ],
  //     })
  //     .exec();

  //   if (duplicate) {
  //     return 'ALREADY_EXIST'; // Reject if a duplicate exists in a different restaurant
  //   }
  //   if (updateRestaurantDto.location) {
  //     updateRestaurantDto.location = JSON.parse(
  //       updateRestaurantDto.location.toString(),
  //     );
  //   }
  //   const { restaurant_id, vendor_id, ...updateFields } = updateRestaurantDto;

  //   let x = await this.restaurantModel.findOneAndUpdate(
  //     {
  //       _id: updateRestaurantDto.restaurant_id,
  //       vendor_id: updateRestaurantDto.vendor_id,
  //     },
  //     {
  //       $set: { ...updateFields },
  //     },
  //     {
  //       new: true,
  //     },
  //   );

  //   let freshdata = await this.vendorModel.aggregate([
  //     {
  //       $match: { _id: getObjectId(user_id) }, // Match by order _id
  //     },
  //     {
  //       $lookup: {
  //         from: 'restaurants',
  //         localField: '_id',
  //         foreignField: 'vendor_id',
  //         as: 'restaurant',
  //       },
  //     },
  //     {
  //       $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true }, // Flatten the restaurant array
  //     },
  //     {
  //       $limit: 10, // Limit to one restaurant
  //     },
  //   ]);

  //   return freshdata[0];
  // }

  async update(updateRestaurantDto: UpdateRestaurantDto, user_id) {
    updateRestaurantDto.vendor_id = getObjectId(user_id);
    updateRestaurantDto.restaurant_id = getObjectId(
      updateRestaurantDto.restaurant_id,
    );

    // ✅ Check for duplicate restaurant by name, phone, or email
    const duplicate = await this.restaurantModel.findOne({
      $and: [
        {
          $or: [
            { name: updateRestaurantDto.name },
            { phone: updateRestaurantDto.phone },
            { email: updateRestaurantDto.email },
          ],
        },
        { _id: { $ne: updateRestaurantDto.restaurant_id } }, // Exclude self
      ],
    });

    if (duplicate) {
      return 'ALREADY_EXIST';
    }

    // ✅ Parse location JSON string if needed
    if (
      updateRestaurantDto.location &&
      typeof updateRestaurantDto.location === 'string'
    ) {
      try {
        updateRestaurantDto.location = JSON.parse(updateRestaurantDto.location);
      } catch (e) {
        console.warn('Invalid location JSON:', e.message);
      }
    }

    // ✅ Extract only fields to update
    const { restaurant_id, vendor_id, ...updateFields } = updateRestaurantDto;

    // ✅ Log update fields for debugging
    console.log('Updating restaurant with fields:', updateFields);

    // ✅ Perform DB update
    const updatedRestaurant = await this.restaurantModel.findOneAndUpdate(
      {
        _id: restaurant_id,
        vendor_id: vendor_id,
      },
      {
        $set: updateFields,
      },
      {
        new: true,
      },
    );

    // ✅ Re-fetch restaurant data with vendor info
    const freshData = await this.vendorModel.aggregate([
      { $match: { _id: getObjectId(user_id) } },
      {
        $lookup: {
          from: 'restaurants',
          localField: '_id',
          foreignField: 'vendor_id',
          as: 'restaurant',
        },
      },
      {
        $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true },
      },
      { $limit: 10 },
    ]);

    return freshData[0];
  }

  remove(id: number) {
    return `This action removes a #${id} restaurant`;
  }
  // async addRestaurantTimings(
  //   restaurantId: string,
  //   newTimings: any,
  //   vendor_id: any,
  // ) {
  //   // Fetch the existing restaurant timings
  //   let restaurant = await this.restaurantModel
  //     .findById(getObjectId(restaurantId))
  //     .exec();

  //   if (!restaurant) {
  //     throw new Error('Restaurant not found');
  //   }
  //   if (newTimings.is_all_day) {
  //     if (
  //       this.doTimeSlotsOverlap(
  //         restaurant.timings.all_days.timings,
  //         newTimings.all_days.timings,
  //       )
  //     ) {
  //       return 'OVERLAP_FOUND';
  //     }
  //   } else {
  //     for (const day of Object.keys(newTimings.specified)) {
  //       //  console.log("before ----",restaurant.timings?.specified[day])
  //       const newSlots = newTimings.specified[day]?.timings;
  //       const existingSlots = restaurant.timings?.specified[day]?.timings || [];

  //       if (this.doTimeSlotsOverlap(existingSlots, newSlots)) {
  //         return 'OVERLAP_FOUND';
  //       }
  //     }
  //   }
  //   restaurant.timings = newTimings;
  //   restaurant = transformSpecifiedTimings(restaurant);

  //   await restaurant.save();
  //   const data = await this.vendorModel.aggregate([
  //     {
  //       $match: { _id: getObjectId(vendor_id) }, // Match by order _id
  //     },
  //     {
  //       $lookup: {
  //         from: 'restaurants',
  //         localField: '_id',
  //         foreignField: 'vendor_id',
  //         as: 'restaurant',
  //       },
  //     },
  //     {
  //       $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true }, // Flatten the restaurant array
  //     },
  //   ]);

  //   return data ? data[0] : {};
  // }

  // Parse "HH:mm" to minutes number for easier comparison
  private parseTime(timeStr: string): number {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  }

  async addRestaurantTimings(
    restaurantId: string,
    newTimings: any,
    vendor_id: string,
  ) {
    console.log('⏱️ addRestaurantTimings called with:');
    console.log('restaurantId:', restaurantId);
    console.log('vendor_id:', vendor_id);
    console.log('newTimings:', JSON.stringify(newTimings, null, 2));

    // Add unique _id if missing, and ensure is_edit_delete is true
    const ensureIsEditDeleteTrue = (timings: any[]) =>
      timings.map((timing) => {
        // Add _id if it does not exist
        const id = timing._id ? timing._id : new Types.ObjectId();
        if (!timing._id) {
          console.log(`🆕 Adding new _id to timing: ${id.toString()}`);
        }

        return {
          _id: id,
          ...timing,
          is_edit_delete: true,
        };
      });

    const restaurant = await this.restaurantModel
      .findById(new Types.ObjectId(restaurantId))
      .exec();

    if (!restaurant) {
      throw new Error('Restaurant not found');
    }

    console.log('✅ Restaurant found:', restaurant.name);

    if (newTimings.is_all_day) {
      console.log('🟢 Handling all_days timings');

      const allDayTimings = ensureIsEditDeleteTrue(
        newTimings.all_days.timings || [],
      );
      const hasAllDayTimings = allDayTimings.length > 0;

      if (!restaurant.timings) {
        restaurant.timings = {
          is_all_day: true,
          all_days: {
            outlet_status: hasAllDayTimings,
            timings: allDayTimings,
          },
          specified: [
            { outlet_status: false, timings: [] },
            { outlet_status: false, timings: [] },
            { outlet_status: false, timings: [] },
            { outlet_status: false, timings: [] },
            { outlet_status: false, timings: [] },
            { outlet_status: false, timings: [] },
            { outlet_status: false, timings: [] },
          ],
        };
      } else {
        restaurant.timings.is_all_day = true;
        restaurant.timings.all_days = {
          outlet_status: hasAllDayTimings,
          timings: allDayTimings,
        };

        // Reset specified timings
        restaurant.timings.specified = [
          { outlet_status: false, timings: [] },
          { outlet_status: false, timings: [] },
          { outlet_status: false, timings: [] },
          { outlet_status: false, timings: [] },
          { outlet_status: false, timings: [] },
          { outlet_status: false, timings: [] },
          { outlet_status: false, timings: [] },
        ];
      }

      restaurant.markModified('timings');
      await restaurant.save();
      console.log('✅ Restaurant timings saved for all_days');
    } else {
      console.log('🟢 Handling specified day-wise timings');

      if (!Array.isArray(newTimings.specified)) {
        throw new Error(
          'Specified timings should be an array when is_all_day is false',
        );
      }

      const specified = newTimings.specified.map((day) => {
        const processedTimings = ensureIsEditDeleteTrue(day.timings || []);
        return {
          outlet_status: processedTimings.length > 0,
          timings: processedTimings,
        };
      });

      restaurant.timings = {
        is_all_day: false,
        all_days: {
          outlet_status: false,
          timings: [],
        },
        specified,
      };

      restaurant.markModified('timings');
      await restaurant.save();
      console.log('✅ Restaurant timings saved for specified days');
    }

    // Fetch updated vendor data with restaurant
    const data = await this.vendorModel.aggregate([
      { $match: { _id: new Types.ObjectId(vendor_id) } },
      {
        $lookup: {
          from: 'restaurants',
          localField: '_id',
          foreignField: 'vendor_id',
          as: 'restaurant',
        },
      },
      {
        $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true },
      },
    ]);

    console.log('✅ Aggregation result:', JSON.stringify(data[0], null, 2));

    return data.length ? data[0] : {};
  }
  // async addRestaurantTimings(
  //   restaurantId: string,
  //   newTimings: any,
  //   vendor_id: string,
  // ) {
  //   console.log('⏱️ addRestaurantTimings called with:');
  //   console.log('restaurantId:', restaurantId);
  //   console.log('vendor_id:', vendor_id);
  //   console.log('newTimings:', JSON.stringify(newTimings, null, 2));

  //   // Utility: Add _id if missing, and ensure is_edit_delete = true unless explicitly false
  //   const ensureIsEditDeleteTrue = (timings: any[]) =>
  //     timings.map((timing) => {
  //       const id = timing._id ? timing._id : new Types.ObjectId();
  //       if (!timing._id) {
  //         console.log(`🆕 Adding new _id to timing: ${id.toString()}`);
  //       }

  //       return {
  //         _id: id,
  //         ...timing,
  //         is_edit_delete: true,
  //       };
  //     });

  //   const restaurant = await this.restaurantModel
  //     .findById(new Types.ObjectId(restaurantId))
  //     .exec();

  //   if (!restaurant) {
  //     throw new Error('Restaurant not found');
  //   }

  //   console.log('✅ Restaurant found:', restaurant.name);

  //   // ====================
  //   // ✅ Handle ALL DAY
  //   // ====================
  //   if (newTimings.is_all_day) {
  //     console.log('🟢 Handling all_days timings');

  //     const allDayTimings = ensureIsEditDeleteTrue(
  //       newTimings.all_days.timings || [],
  //     );
  //     const hasAllDayTimings = allDayTimings.length > 0;

  //     restaurant.timings = {
  //       is_all_day: true,
  //       all_days: {
  //         outlet_status: hasAllDayTimings,
  //         timings: allDayTimings,
  //       },
  //       specified: [
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //       ],
  //     };

  //     restaurant.markModified('timings');
  //     await restaurant.save();
  //     console.log('✅ Restaurant timings saved for all_days');
  //   }
  //   // ========================
  //   // ✅ Handle SPECIFIED DAYS
  //   // ========================
  //   else {
  //     console.log('🟢 Handling specified day-wise timings');

  //     if (!Array.isArray(newTimings.specified)) {
  //       throw new Error(
  //         'Specified timings should be an array when is_all_day is false',
  //       );
  //     }

  //     // Get current timings if any, else initialize
  //     const currentTimings =
  //       restaurant.timings?.specified ||
  //       Array(7).fill({ outlet_status: false, timings: [] });

  //     // Prepare updated specified timings (0 - 6 days)
  //     const updatedSpecified: {
  //       outlet_status: boolean;
  //       timings: {
  //         days_of_week: number;
  //         is_edit_delete: boolean;
  //         open_times: string;
  //         close_time: string;
  //       }[];
  //     }[] = Array.from({ length: 7 }, (_, dayIndex) => {
  //       const incomingDay = newTimings.specified?.[dayIndex];
  //       const existingDay = restaurant.timings?.specified?.[dayIndex] || {
  //         outlet_status: false,
  //         timings: [],
  //       };

  //       if (incomingDay) {
  //         const newTimingsList = ensureIsEditDeleteTrue(
  //           incomingDay.timings || [],
  //         );
  //         const hasNewTimings = newTimingsList.length > 0;

  //         let outlet_status = existingDay.outlet_status;

  //         // Only update outlet_status if any of the new timings are not marked as edit/delete = true
  //         if (newTimingsList.some((t) => t.is_edit_delete === false)) {
  //           outlet_status = hasNewTimings;
  //         }
  //         console.log(
  //           `Day ${dayIndex} — timings count: ${newTimingsList.length}, setting outlet_status = ${hasNewTimings}`,
  //         );

  //         return {
  //           outlet_status,
  //           timings: newTimingsList,
  //         };
  //       } else {
  //         // No update for this day — keep old data
  //         return existingDay;
  //       }
  //     });

  //     restaurant.timings = {
  //       is_all_day: false,
  //       all_days: {
  //         outlet_status: false,
  //         timings: [],
  //       },
  //       specified: updatedSpecified as [
  //         {
  //           outlet_status: boolean;
  //           timings: {
  //             days_of_week: number;
  //             is_edit_delete: boolean;
  //             open_times: string;
  //             close_time: string;
  //           }[];
  //         },
  //         {
  //           outlet_status: boolean;
  //           timings: {
  //             days_of_week: number;
  //             is_edit_delete: boolean;
  //             open_times: string;
  //             close_time: string;
  //           }[];
  //         },
  //         {
  //           outlet_status: boolean;
  //           timings: {
  //             days_of_week: number;
  //             is_edit_delete: boolean;
  //             open_times: string;
  //             close_time: string;
  //           }[];
  //         },
  //         {
  //           outlet_status: boolean;
  //           timings: {
  //             days_of_week: number;
  //             is_edit_delete: boolean;
  //             open_times: string;
  //             close_time: string;
  //           }[];
  //         },
  //         {
  //           outlet_status: boolean;
  //           timings: {
  //             days_of_week: number;
  //             is_edit_delete: boolean;
  //             open_times: string;
  //             close_time: string;
  //           }[];
  //         },
  //         {
  //           outlet_status: boolean;
  //           timings: {
  //             days_of_week: number;
  //             is_edit_delete: boolean;
  //             open_times: string;
  //             close_time: string;
  //           }[];
  //         },
  //         {
  //           outlet_status: boolean;
  //           timings: {
  //             days_of_week: number;
  //             is_edit_delete: boolean;
  //             open_times: string;
  //             close_time: string;
  //           }[];
  //         },
  //       ],
  //     };

  //     restaurant.markModified('timings');
  //     await restaurant.save();
  //     console.log('✅ Restaurant timings saved for specified days');
  //   }

  //   // ========================
  //   // ✅ Return updated vendor
  //   // ========================
  //   const data = await this.vendorModel.aggregate([
  //     { $match: { _id: new Types.ObjectId(vendor_id) } },
  //     {
  //       $lookup: {
  //         from: 'restaurants',
  //         localField: '_id',
  //         foreignField: 'vendor_id',
  //         as: 'restaurant',
  //       },
  //     },
  //     {
  //       $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true },
  //     },
  //   ]);

  //   console.log('✅ Aggregation result:', JSON.stringify(data[0], null, 2));

  //   return data.length ? data[0] : {};
  // }

  async findById(id: string) {
    return this.restaurantModel.findById(id).exec(); // Assuming you're using Mongoose
  }

  async updateTiming(
    restaurantId: string,
    timingId: string,
    open_times: string,
    close_time: string,
    vendorId: string,
  ) {
    const restaurant = await this.restaurantModel.findById(restaurantId).exec();

    if (!restaurant) {
      throw new Error('Restaurant not found');
    }

    let found = false;

    // CASE 1: Update `all_days.timings` if is_all_day = true
    if (restaurant.timings?.is_all_day) {
      const index = restaurant.timings.all_days.timings.findIndex(
        (t: any) => t._id.toString() === timingId,
      );

      if (index !== -1) {
        restaurant.timings.all_days.timings[index].open_times = open_times;
        restaurant.timings.all_days.timings[index].close_time = close_time;
        found = true;
        restaurant.markModified('timings.all_days.timings');
      }
    }

    // CASE 2: Update `specified[i].timings` if not found and is_all_day = false
    if (!found && restaurant.timings?.specified) {
      for (let i = 0; i < 7; i++) {
        if (!restaurant.timings.specified[i]?.timings) continue;

        const index = restaurant.timings.specified[i].timings.findIndex(
          (t: any) => t._id.toString() === timingId,
        );

        if (index !== -1) {
          restaurant.timings.specified[i].timings[index].open_times =
            open_times;
          restaurant.timings.specified[i].timings[index].close_time =
            close_time;
          found = true;
          restaurant.markModified('timings.specified');
          break;
        }
      }
    }

    if (!found) {
      return null; // Not found in either structure
    }

    await restaurant.save();

    // Return updated vendor with embedded restaurant
    const data = await this.vendorModel.aggregate([
      { $match: { _id: new Types.ObjectId(vendorId) } },
      {
        $lookup: {
          from: 'restaurants',
          localField: '_id',
          foreignField: 'vendor_id',
          as: 'restaurant',
        },
      },
      { $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true } },
    ]);

    return data.length ? data[0] : {};
  }

  async deleteRestaurantTimings(data, vendor_id) {
    const query = { _id: getObjectId(data.restaurant_id) };
    const restaurant = await this.restaurantModel.findById(query._id).lean();

    console.log('Incoming data:', data);
    console.log(
      'Original restaurant timings:',
      JSON.stringify(restaurant.timings, null, 2),
    );

    if (data.is_all_day && data.day_of_week === 0) {
      // Handle all_days timing delete
      if (restaurant.timings?.all_days?.timings) {
        if (restaurant.timings.all_days.timings[data.index]) {
          restaurant.timings.all_days.timings.splice(data.index, 1);

          if (restaurant.timings.all_days.timings.length === 0) {
            // Reset the whole all_days object, not just timings
            await this.restaurantModel.updateOne(query, {
              $set: {
                'timings.all_days': {
                  outlet_status: false,
                  timings: [],
                },
              },
            });
            console.log(
              'Reset timings.all_days as timings array is now empty.',
            );
          } else {
            // Otherwise, update with remaining timings
            await this.restaurantModel.updateOne(query, {
              $set: {
                'timings.all_days.timings': restaurant.timings.all_days.timings,
              },
            });
            console.log(
              'Updated timings.all_days.timings:',
              restaurant.timings.all_days.timings,
            );
          }
        }
      }
    } else if (!data.is_all_day && data.day_of_week !== 0) {
      // Handle specified day timing delete
      const dayIndex = data.day_of_week - 1;

      if (restaurant.timings?.specified?.[dayIndex]?.timings) {
        if (restaurant.timings.specified[dayIndex].timings[data.index]) {
          restaurant.timings.specified[dayIndex].timings.splice(data.index, 1);

          if (restaurant.timings.specified[dayIndex].timings.length === 0) {
            // If empty, unset the specific day timings field
            await this.restaurantModel.updateOne(query, {
              $unset: {
                [`timings.specified.${dayIndex}.timings`]: '',
              },
            });
            console.log(
              `Unset timings.specified[${dayIndex}].timings as array is now empty.`,
            );
          } else {
            // Otherwise, update with remaining timings
            await this.restaurantModel.updateOne(query, {
              $set: {
                [`timings.specified.${dayIndex}.timings`]:
                  restaurant.timings.specified[dayIndex].timings,
              },
            });
            console.log(
              `Updated timings.specified[${dayIndex}].timings:`,
              restaurant.timings.specified[dayIndex].timings,
            );
          }
        }
      }
    }

    // Refetch updated data
    let freshdata = await this.vendorModel.aggregate([
      {
        $match: { _id: getObjectId(vendor_id) },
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
        $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true },
      },
      {
        $limit: 10,
      },
    ]);

    console.log(
      'Updated restaurant timings after deletion:',
      JSON.stringify(freshdata[0]?.restaurant?.timings, null, 2),
    );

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

  doTimeSlotsOverlap(
    existingSlots,
    newSlots,
  ): boolean | { overlapFound: boolean; overlaps?: any[] } {
    const overlaps = [];

    for (const newSlot of newSlots) {
      const newStart = new Date(
        `1970-01-01T${newSlot.open_times}:00Z`,
      ).getTime();
      const newEnd = new Date(`1970-01-01T${newSlot.close_time}:00Z`).getTime();

      for (const existingSlot of existingSlots) {
        const existingStart = new Date(
          `1970-01-01T${existingSlot.open_times}:00Z`,
        ).getTime();
        const existingEnd = new Date(
          `1970-01-01T${existingSlot.close_time}:00Z`,
        ).getTime();

        // Exact match
        if (newStart === existingStart && newEnd === existingEnd) {
          overlaps.push({ type: 'exact', newSlot, existingSlot });
        }

        // Overlap check
        else if (newStart < existingEnd && newEnd > existingStart) {
          overlaps.push({ type: 'partial', newSlot, existingSlot });
        }
      }
    }

    if (overlaps.length > 0) {
      console.log('Overlaps found:', overlaps);
      return { overlapFound: true, overlaps };
    }

    return { overlapFound: false };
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
  // async itemList(body, customer_id) {
  //   return await this.dishCategoryModel
  //     .aggregate([
  //       {
  //         $match: {
  //           $expr: {
  //             $eq: [
  //               { $replaceAll: { input: '$name', find: ' ', replacement: '' } }, // Remove spaces from the field
  //               body.dish_name.replace(/\s+/g, ''), // Remove spaces from the input dish_name using JavaScript
  //             ],
  //           },
  //         },
  //       },
  //       {
  //         $lookup: {
  //           from: 'dish-item', // The name of the restaurants collection
  //           localField: '_id', // Field in the foodCategoryModel collection
  //           foreignField: 'dish_category_id', // Field in the restaurants collection
  //           as: 'dish-item', // Output the matching documents in the "restaurant" array
  //         },
  //       },
  //       {
  //         $unwind: { path: '$dish-item', preserveNullAndEmptyArrays: true }, // Unwind comments if they exist
  //       },
  //       {
  //         $lookup: {
  //           from: 'restaurants',
  //           localField: 'dish-item.restaurant_id',
  //           foreignField: '_id',
  //           as: 'restaurant',
  //         },
  //       },
  //       {
  //         $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true }, // Flatten the restaurant array
  //       },
  //       {
  //         $lookup: {
  //           from: 'customer-like-restaurant',
  //           let: {
  //             restaurant_id: '$restaurant._id',
  //             customer_id: getObjectId(customer_id),
  //           },
  //           pipeline: [
  //             {
  //               $match: {
  //                 $expr: {
  //                   $and: [
  //                     { $eq: ['$customer_id', '$$customer_id'] }, // Match customer_id
  //                     { $eq: ['$restaurant_id', '$$restaurant_id'] },
  //                   ],
  //                 },
  //               },
  //             },
  //           ],
  //           as: 'likedRestaurant',
  //         },
  //       },
  //       {
  //         $sort: { createdAt: -1 }, // Sorting by creation time
  //       },
  //       {
  //         $addFields: {
  //           'restaurant.likedRestaurant': {
  //             $cond: {
  //               if: { $gt: [{ $size: '$likedRestaurant' }, 0] }, // If likedRestaurant array size > 0
  //               then: true, // If the customer has liked the restaurant
  //               else: false, // Otherwise, false
  //             },
  //           },
  //         },
  //       },
  //       {
  //         $project: {
  //           name: 1, // Include the dish category name
  //           'dish-items': 1, // Include the dish-items (even if they are empty or null)
  //           restaurant: 1, // Include restaurant name if available,
  //           likedRestaurant: 1,
  //         },
  //       },

  //       {
  //         $limit: 1, // Limit to only the first result to stop after the first category is found
  //       },
  //     ])
  //     .exec();
  // }
  async itemList(body, customer_id) {
    const { latitude, longitude, dish_name } = body;
    const maxDistanceInMeters = 10000;

    // Step 1: Get Dish Category ID using trimmed case-insensitive match
    const category = await this.dishCategoryModel.findOne({
      name: { $regex: new RegExp(dish_name.trim(), 'i') },
    });

    if (!category) {
      return {
        data: [],
        message: 'Dish category not found',
      };
    }

    // Step 2: Aggregate Restaurants Nearby with Dishes in that Category
    const restaurants = await this.foodOrderModel.db
      .collection('restaurants')
      .aggregate([
        {
          $geoNear: {
            near: { type: 'Point', coordinates: [longitude, latitude] },
            distanceField: 'distanceInMeters', // more accurate name
            maxDistance: maxDistanceInMeters,
            spherical: true,
          },
        },
        {
          $match: { is_online: true },
        },
        {
          $lookup: {
            from: 'vendors',
            localField: 'vendor_id',
            foreignField: '_id',
            as: 'vendor',
          },
        },
        { $unwind: '$vendor' },
        {
          $match: {
            'vendor.is_deleted': false,
            'vendor.is_kyc_completed': true,
            'vendor.is_active': true,
            'vendor.bank_detail.status': 'approved',
            'vendor.fssai_detail.status': 'approved',
            'vendor.gstn_detail.status': 'approved',
            'vendor.pan_detail.status': 'approved',
          },
        },
        {
          $lookup: {
            from: 'dish-item',
            let: { restaurantId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$restaurant_id', '$$restaurantId'] },
                      { $eq: ['$dish_category_id', category._id] },
                    ],
                  },
                },
              },
            ],
            as: 'dishes',
          },
        },
        {
          $match: {
            'dishes.0': { $exists: true }, // only restaurants with matching dishes
          },
        },
        {
          $lookup: {
            from: 'customer-like-restaurant',
            let: {
              restaurant_id: '$_id',
              customer_id: getObjectId(customer_id),
            },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$customer_id', '$$customer_id'] },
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
            likedRestaurant: {
              $cond: {
                if: { $gt: [{ $size: '$likedRestaurant' }, 0] },
                then: true,
                else: false,
              },
            },
            dish_name: dish_name,
            distanceInKm: { $divide: ['$distanceInMeters', 1000] }, // convert meters to KM
          },
        },
        {
          $project: {
            name: 1,
            about: 1,
            address: 1,
            location: 1,
            phone: 1,
            email: 1,
            vendor: 1,
            likedRestaurant: 1,
            dishes: 1,
            banner: 1,
            timings: 1,
            is_online: 1,
            minimum_order_value: 1,
            veg_non_veg: 1,
            minimum_order_preparation_time: 1,
            distanceInKm: 1,
            dish_name: 1,
            food_rating_avg: 1,
            packaging_rating_avg: 1,
            taste_rating_avg: 1,
            total_food_reviews: 1,
            value_rating_avg: 1,
          },
        },
      ])
      .toArray();

    return restaurants;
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
  async deleteRestaurantAsset(restaurantId: string, index: number) {
    console.log(
      'Deleting asset at index:',
      index,
      'for restaurant:',
      restaurantId,
    );

    const restaurant = await this.restaurantModel.findById(restaurantId);
    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    if (
      !Array.isArray(restaurant.assets) ||
      index < 0 ||
      index >= restaurant.assets.length
    ) {
      throw new NotFoundException({
        statusCode: 404,
        status: 'error',
        message: 'Asset not found for the given index',
        data: null,
      });
    }

    const removedAsset = restaurant.assets.splice(index, 1)[0];
    await restaurant.save();

    // Optional: Delete file from file system
    const fullPath = path.join(process.cwd(), removedAsset);
    fs.unlink(fullPath, (err) => {
      if (err) {
        console.warn('File deletion failed:', fullPath, err.message);
      } else {
        console.log('File deleted:', fullPath);
      }
    });

    // Fetch updated restaurant
    const updatedRestaurant = await this.restaurantModel.findById(restaurantId);

    return {
      message: 'Asset deleted successfully',
      deletedAsset: removedAsset,
      restaurant: updatedRestaurant,
    };
  }
}
