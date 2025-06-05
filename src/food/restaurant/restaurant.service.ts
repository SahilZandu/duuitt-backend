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
  ) { }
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
    console.log(type,'this is the nodu');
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

  // async addRestaurantTimings(
  //   restaurantId: string,
  //   newTimings: any,
  //   vendor_id: string,
  // ) {
  //   console.log('⏱️ addRestaurantTimings called with:');
  //   console.log('restaurantId:', restaurantId);
  //   console.log('vendor_id:', vendor_id);
  //   console.log('newTimings:', JSON.stringify(newTimings, null, 2));

  //   const ensureIsEditDeleteTrue = (timings: any[]) =>
  //     timings.map((timing) => ({
  //       ...timing,
  //       is_edit_delete:
  //         timing.is_edit_delete === false
  //           ? true
  //           : timing.is_edit_delete || true,
  //     }));

  //   const restaurant = await this.restaurantModel
  //     .findById(new Types.ObjectId(restaurantId))
  //     .exec();

  //   if (!restaurant) {
  //     throw new Error('Restaurant not found');
  //   }

  //   console.log('✅ Restaurant found:', restaurant.name);

  //   if (newTimings.is_all_day) {
  //     console.log('🟢 Handling all_days timings');

  //     // Update the timings object if not exists
  //     if (!restaurant.timings) {
  //       restaurant.timings = {
  //         is_all_day: true,
  //         all_days: {
  //           outlet_status: newTimings.all_days.outlet_status,
  //           timings: ensureIsEditDeleteTrue(newTimings.all_days.timings),
  //         },
  //         specified: [
  //           { outlet_status: false, timings: [] },
  //           { outlet_status: false, timings: [] },
  //           { outlet_status: false, timings: [] },
  //           { outlet_status: false, timings: [] },
  //           { outlet_status: false, timings: [] },
  //           { outlet_status: false, timings: [] },
  //           { outlet_status: false, timings: [] },
  //         ],
  //       };

  //       restaurant.markModified('timings');
  //       await restaurant.save();
  //       console.log('✅ Restaurant timings saved for all_days');
  //     } else {
  //       restaurant.timings.is_all_day = true;

  //       // Set all_days timings
  //       restaurant.timings.all_days = {
  //         outlet_status: newTimings.all_days.outlet_status,
  //         timings: ensureIsEditDeleteTrue(newTimings.all_days.timings),
  //       };

  //       // Reset all specified timings
  //       if (
  //         !Array.isArray(restaurant.timings.specified) ||
  //         restaurant.timings.specified.length !== 7
  //       ) {
  //         restaurant.timings.specified = [
  //           { outlet_status: false, timings: [] },
  //           { outlet_status: false, timings: [] },
  //           { outlet_status: false, timings: [] },
  //           { outlet_status: false, timings: [] },
  //           { outlet_status: false, timings: [] },
  //           { outlet_status: false, timings: [] },
  //           { outlet_status: false, timings: [] },
  //         ];
  //       } else {
  //         for (let i = 0; i < 7; i++) {
  //           restaurant.timings.specified[i].outlet_status = false;
  //           restaurant.timings.specified[i].timings = [];
  //         }
  //       }
  //     }

  //     restaurant.markModified('timings');
  //     await restaurant.save();
  //     console.log('✅ Restaurant timings saved for all_days');
  //   } else {
  //     console.log('🟢 Handling specified day-wise timings');

  //     if (!Array.isArray(newTimings.specified)) {
  //       throw new Error(
  //         'Specified timings should be an array when is_all_day is false',
  //       );
  //     }

  //     restaurant.timings = {
  //       is_all_day: false,
  //       all_days: {
  //         outlet_status: false,
  //         timings: [],
  //       },
  //       specified: newTimings.specified.map((day) => ({
  //         outlet_status: day.outlet_status,
  //         timings: ensureIsEditDeleteTrue(day.timings || []),
  //       })),
  //     };

  //     await restaurant.save();
  //     console.log('✅ Restaurant timings saved for specified days');
  //   }

  //   // Fetch updated vendor data with restaurant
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
          is_edit_delete:
            timing.is_edit_delete === false
              ? true
              : timing.is_edit_delete || true,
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
  async findById(id: string) {
    return this.restaurantModel.findById(id).exec(); // Assuming you're using Mongoose
  }
  // async updateRestaurantTimings(
  //   restaurantId: string,
  //   newTimings: any,
  //   vendor_id: string,
  // ) {
  //   console.log('Incoming restaurantId:', restaurantId);
  //   console.log('Incoming vendor_id:', vendor_id);
  //   console.log('Incoming newTimings:', JSON.stringify(newTimings, null, 2));

  //   const restaurant = await this.restaurantModel
  //     .findById(new Types.ObjectId(restaurantId))
  //     .exec();

  //   if (!restaurant) {
  //     console.error('Restaurant not found');
  //     throw new Error('Restaurant not found');
  //   }

  //   console.log(
  //     'Existing restaurant timings:',
  //     JSON.stringify(restaurant.timings, null, 2),
  //   );

  //   // Initialize timings if not present
  //   if (!restaurant.timings) {
  //     restaurant.timings = {
  //       is_all_day: false,
  //       all_days: { outlet_status: false, timings: [] },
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
  //     console.log('Initialized empty timings structure');
  //   }

  //   if (newTimings.is_all_day) {
  //     restaurant.timings.is_all_day = true;

  //     // Ensure all_days.timings is an array
  //     if (!Array.isArray(restaurant.timings.all_days.timings)) {
  //       restaurant.timings.all_days.timings = [];
  //     }

  //     const index = newTimings.index ?? 0;
  //     const timingEntry = {
  //       ...newTimings.timings,
  //       days_of_week:
  //         typeof newTimings.day_of_week === 'number'
  //           ? newTimings.day_of_week
  //           : 0,
  //     };

  //     // Update or add timing at index
  //     if (restaurant.timings.all_days.timings[index]) {
  //       restaurant.timings.all_days.timings[index] = timingEntry;
  //     } else {
  //       restaurant.timings.all_days.timings.push(timingEntry);
  //     }

  //     restaurant.timings.all_days.outlet_status =
  //       restaurant.timings.all_days.timings.length > 0;

  //     console.log(
  //       'Updated all_day timings:',
  //       JSON.stringify(restaurant.timings.all_days.timings, null, 2),
  //     );
  //   } else {
  //     restaurant.timings.is_all_day = false;

  //     const dayIndex =
  //       typeof newTimings.day_of_week === 'number' ? newTimings.day_of_week : 0;

  //     // Ensure specified is valid
  //     if (
  //       !Array.isArray(restaurant.timings.specified) ||
  //       restaurant.timings.specified.length !== 7
  //     ) {
  //       restaurant.timings.specified = [
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //       ];
  //     }

  //     if (!restaurant.timings.specified[dayIndex]) {
  //       restaurant.timings.specified[dayIndex] = {
  //         outlet_status: false,
  //         timings: [],
  //       };
  //     }

  //     if (!Array.isArray(restaurant.timings.specified[dayIndex].timings)) {
  //       restaurant.timings.specified[dayIndex].timings = [];
  //     }

  //     const index = newTimings.index ?? 0;
  //     const timingEntry = newTimings.specified?.[0]?.timings?.[0];

  //     if (timingEntry) {
  //       if (restaurant.timings.specified[dayIndex].timings[index]) {
  //         restaurant.timings.specified[dayIndex].timings[index] = timingEntry;
  //       } else {
  //         restaurant.timings.specified[dayIndex].timings.push(timingEntry);
  //       }

  //       restaurant.timings.specified[dayIndex].outlet_status =
  //         restaurant.timings.specified[dayIndex].timings.length > 0;

  //       console.log(
  //         `Updated timings for day ${dayIndex}:`,
  //         JSON.stringify(
  //           restaurant.timings.specified[dayIndex].timings,
  //           null,
  //           2,
  //         ),
  //       );
  //     } else {
  //       console.warn('No valid timing entry found to update');
  //     }
  //   }

  //   // Mark fields as modified
  //   restaurant.markModified('timings.all_days');
  //   restaurant.markModified('timings.specified');
  //   restaurant.markModified('timings.is_all_day');

  //   // Save changes
  //   await restaurant.save();
  //   console.log('Timings updated and saved successfully');
  //   console.log(
  //     'Updated restaurant timings:',
  //     JSON.stringify(restaurant.timings, null, 2),
  //   );

  //   // Return updated vendor with populated restaurant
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
  //     { $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true } },
  //   ]);

  //   console.log('Returning updated vendor data');
  //   return data.length ? data[0] : {};
  // }

  // async updateRestaurantTimings(data, vendor_id) {
  //   const query = { _id: getObjectId(data.restaurant_id) };
  //   const restaurant = await this.restaurantModel.findById(query._id).lean();

  //   if (data.is_all_day && data.day_of_week === 0) {
  //     const existingSlots = restaurant.timings.all_days.timings;
  //     //const overlap = this.doTimeSlotsOverlap(existingSlots, [data.item]);
  //     // if (overlap) {
  //     //   return "OVERLAP_FOUND";
  //     // }
  //     const update = {
  //       $set: {
  //         [`timings.all_days.timings.${data.index}`]: data.item, // Update specific index
  //       },
  //     };

  //     await this.restaurantModel.updateOne(query, update);
  //   }
  //   // If is_all_day is false and day_of_week is not 0
  //   else if (!data.is_all_day && data.day_of_week !== 0) {
  //     const existingSlots =
  //       restaurant.timings.specified[data.day_of_week].timings;
  //     // const overlap = this.doTimeSlotsOverlap(existingSlots, [data.item]);
  //     //   if (overlap) {
  //     //     return "OVERLAP_FOUND";
  //     //   }
  //     const update = {
  //       $set: {
  //         [`timings.specified.${data.day_of_week - 1}.timings.${data.index}`]:
  //           data.item,
  //       },
  //     };
  //     await this.restaurantModel.updateOne(query, update);
  //   }

  //   data = await this.vendorModel.aggregate([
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
  //     {
  //       $limit: 10, // Limit to one restaurant
  //     },
  //   ]);

  //   return data[0];
  // }

  // async updateRestaurantTimings(
  //   data: {
  //     restaurant_id: string;
  //     is_all_day: boolean;
  //     day_of_week: number; // 0 means all days, 1-7 for specific days
  //     index: number; // index in the timings array
  //     item: {
  //       is_edit_delete: boolean;
  //       open_times: string;
  //       close_time: string;
  //       days_of_week?: number; // optional, will be set in code
  //     };
  //   },
  //   vendor_id: string,
  // ) {
  //   const query = { _id: getObjectId(data.restaurant_id) };

  //   // Fetch restaurant from DB
  //   const restaurant = await this.restaurantModel.findById(query._id).lean();

  //   if (!restaurant) {
  //     throw new Error('Restaurant not found');
  //   }

  //   // Initialize timings if missing
  //   if (!restaurant.timings) {
  //     restaurant.timings = {
  //       is_all_day: false,
  //       all_days: {
  //         outlet_status: false,
  //         timings: [],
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

  //     await this.restaurantModel.updateOne(query, {
  //       $set: { timings: restaurant.timings },
  //     });

  //     console.log('Initialized timings for restaurant', restaurant._id);
  //   }

  //   // Handle all day timings update
  //   if (data.is_all_day && data.day_of_week === 0) {
  //     if (!restaurant.timings.all_days) {
  //       restaurant.timings.all_days = {
  //         outlet_status: false,
  //         timings: [],
  //       };
  //     }

  //     if (restaurant.timings.all_days.timings.length > data.index) {
  //       restaurant.timings.all_days.timings[data.index] = data.item;
  //     } else {
  //       restaurant.timings.all_days.timings.push(data.item);
  //     }

  //     // Set days_of_week = 0 for all timings in all_days
  //     restaurant.timings.all_days.timings =
  //       restaurant.timings.all_days.timings.map((timing) => ({
  //         ...timing,
  //         days_of_week: 0,
  //       }));

  //     console.log(
  //       'Updated all_days timings:',
  //       restaurant.timings.all_days.timings,
  //     );

  //     await this.restaurantModel.updateOne(query, {
  //       $set: {
  //         'timings.all_days': restaurant.timings.all_days,
  //         'timings.is_all_day': true,
  //       },
  //     });
  //   }
  //   // Handle specified day timings update
  //   else if (!data.is_all_day && data.day_of_week !== 0) {
  //     if (
  //       !restaurant.timings.specified ||
  //       restaurant.timings.specified.length !== 7
  //     ) {
  //       restaurant.timings.specified = [
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //         { outlet_status: false, timings: [] },
  //       ];
  //     }

  //     const dayIndex = data.day_of_week - 1;

  //     if (!restaurant.timings.specified[dayIndex].timings) {
  //       restaurant.timings.specified[dayIndex].timings = [];
  //     }

  //     if (restaurant.timings.specified[dayIndex].timings.length > data.index) {
  //       restaurant.timings.specified[dayIndex].timings[data.index] = {
  //         ...data.item,
  //         days_of_week: data.day_of_week,
  //       };
  //     } else {
  //       restaurant.timings.specified[dayIndex].timings.push({
  //         ...data.item,
  //         days_of_week: data.day_of_week,
  //       });
  //     }

  //     // Update days_of_week for each timing in specified day
  //     restaurant.timings.specified[dayIndex].timings =
  //       restaurant.timings.specified[dayIndex].timings.map((timing) => ({
  //         ...timing,
  //         days_of_week: data.day_of_week,
  //       }));

  //     console.log(
  //       `Updated specified timings for day ${data.day_of_week}:`,
  //       restaurant.timings.specified[dayIndex].timings,
  //     );

  //     await this.restaurantModel.updateOne(query, {
  //       $set: {
  //         [`timings.specified.${dayIndex}`]:
  //           restaurant.timings.specified[dayIndex],
  //         'timings.is_all_day': false,
  //       },
  //     });
  //   }

  //   // Sync all_days timings to specified only if NOT updating all_days (day_of_week !== 0)
  //   if (
  //     data.day_of_week !== 0 && // <---- this check prevents syncing on all_days update
  //     restaurant.timings.all_days?.timings?.length > 0 &&
  //     restaurant.timings.specified?.every(
  //       (day) => !day.timings || day.timings.length === 0,
  //     )
  //   ) {
  //     console.log(
  //       'Syncing all_days timings to specified timings because specified is empty',
  //     );

  //     for (let i = 0; i < 7; i++) {
  //       restaurant.timings.specified[i] = {
  //         outlet_status: restaurant.timings.all_days.outlet_status,
  //         timings: restaurant.timings.all_days.timings.map((item) => ({
  //           ...item,
  //           days_of_week: i + 1,
  //         })),
  //       };
  //     }

  //     await this.restaurantModel.updateOne(query, {
  //       $set: {
  //         'timings.specified': restaurant.timings.specified,
  //         'timings.is_all_day': false,
  //       },
  //     });

  //     console.log('All days timings synced to specified timings.');
  //   }

  //   // Return updated vendor with restaurants info
  //   const result = await this.vendorModel.aggregate([
  //     { $match: { _id: getObjectId(vendor_id) } },
  //     {
  //       $lookup: {
  //         from: 'restaurants',
  //         localField: '_id',
  //         foreignField: 'vendor_id',
  //         as: 'restaurant',
  //       },
  //     },
  //     { $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true } },
  //     { $limit: 10 },
  //   ]);

  //   return result[0];
  // }

  // async deleteRestaurantTimings(data, vendor_id) {
  //   const query = { _id: getObjectId(data.restaurant_id) };
  //   const restaurant = await this.restaurantModel.findById(query._id).lean();
  //   if (data.is_all_day && data.day_of_week === 0) {
  //     if (restaurant.timings?.all_days?.timings) {
  //       if (restaurant.timings.all_days.timings[data.index]) {
  //         restaurant.timings.all_days.timings.splice(data.index, 1);
  //         const update = {
  //           $set: {
  //             'timings.all_days.timings': restaurant.timings.all_days.timings,
  //           },
  //         };
  //         await this.restaurantModel.updateOne(query, update);
  //       }
  //     }
  //   } else if (!data.is_all_day && data.day_of_week !== 0) {
  //     if (restaurant.timings?.specified?.[data.day_of_week]?.timings) {
  //       if (
  //         restaurant.timings.specified[data.day_of_week - 1].timings[data.index]
  //       ) {
  //         restaurant.timings.specified[data.day_of_week - 1].timings.splice(
  //           data.index,
  //           1,
  //         );
  //         const update = {
  //           $set: {
  //             [`timings.specified.${data.day_of_week - 1}.timings`]:
  //               restaurant.timings.specified[data.day_of_week - 1].timings,
  //           },
  //         };
  //         await this.restaurantModel.updateOne(query, update);
  //       }
  //     }
  //   }
  //   let freshdata = await this.vendorModel.aggregate([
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
  //     {
  //       $limit: 10, // Limit to one restaurant
  //     },
  //   ]);
  //   return freshdata[0];
  // }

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
