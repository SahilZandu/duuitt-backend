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
import { Banner } from '../vendor/entities/banner.schema';
import { Team } from '../vendor/entities/team.schema';
import { VendorRequest } from '../vendor-requests/entities/vendorrequest.entity';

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
    private readonly foodOrderModel: Model<any>,
    @InjectModel(Banner.name) private readonly BannerModel: Model<Banner>,
    @InjectModel(Team.name)
    private readonly teamModel: Model<Team>,
    @InjectModel(VendorRequest.name)
    private readonly vendorRequestModel: Model<VendorRequest>,
    // Add this line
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

  async getTeamMemberById(teamId) {
    const teamMember = await this.teamModel
      .findOne({ _id: getObjectId(teamId) })
      .populate('vendor_id', 'name email phone')
      .exec();
    if (!teamMember) {
      throw new NotFoundException('Team member not found');
    }
    return teamMember;
  }

  async findAll(body, customer_id, type) {
    // console.log(type, 'this is the nodu');
    if (type === 'admin') {
      //return await this.restaurantModel.find().sort({ created_at: -1 }); // Use 'createdAt' if that's your field name

      return await this.restaurantModel
        .find()
        .sort({ createdAt: -1 })
        .populate({
          path: 'vendor_id',
          select: 'name email phone is_kyc_completed is_active is_deleted',
          model: 'Vendor',
        });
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
  async getById(restaurant_id: string) {
    return this.restaurantModel.findById(restaurant_id).select('assets');
  }
  // async update(updateRestaurantDto: UpdateRestaurantDto, user_id) {
  //   updateRestaurantDto.vendor_id = getObjectId(user_id);
  //   updateRestaurantDto.restaurant_id = getObjectId(
  //     updateRestaurantDto.restaurant_id,
  //   );

  //   // ✅ Check for duplicate restaurant by name, phone, or email
  //   const duplicate = await this.restaurantModel.findOne({
  //     $and: [
  //       {
  //         $or: [
  //           { name: updateRestaurantDto.name },
  //           { phone: updateRestaurantDto.phone },
  //           { email: updateRestaurantDto.email },
  //         ],
  //       },
  //       { _id: { $ne: updateRestaurantDto.restaurant_id } }, // Exclude self
  //     ],
  //   });

  //   if (duplicate) {
  //     return 'ALREADY_EXIST';
  //   }

  //   // ✅ Parse location JSON string if needed
  //   if (
  //     updateRestaurantDto.location &&
  //     typeof updateRestaurantDto.location === 'string'
  //   ) {
  //     try {
  //       updateRestaurantDto.location = JSON.parse(updateRestaurantDto.location);
  //     } catch (e) {
  //       console.warn('Invalid location JSON:', e.message);
  //     }
  //   }

  //   // ✅ Extract only fields to update
  //   const { restaurant_id, vendor_id, ...updateFields } = updateRestaurantDto;

  //   // ✅ Log update fields for debugging
  //   console.log('Updating restaurant with fields:', updateFields);

  //   // ✅ START: Force is_online to true when updating any restaurant data
  //   updateFields.is_online = true;
  //   // ✅ END: Force is_online to true when updating any restaurant data

  //   // ✅ Perform DB update
  //   const updatedRestaurant = await this.restaurantModel.findOneAndUpdate(
  //     {
  //       _id: restaurant_id,
  //       vendor_id: vendor_id,
  //     },
  //     {
  //       $set: updateFields,
  //     },
  //     {
  //       new: true,
  //     },
  //   );

  //   // ✅ Re-fetch restaurant data with vendor info
  //   const freshData = await this.vendorModel.aggregate([
  //     { $match: { _id: getObjectId(user_id) } },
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
  //     { $limit: 10 },
  //   ]);

  //   return freshData[0];
  // }

  async update(
    updateRestaurantDto: UpdateRestaurantDto,
    user_id: string,
    user_type: string,
  ) {
    if (user_type === 'admin') {
      updateRestaurantDto.vendor_id = getObjectId(
        updateRestaurantDto.vendor_id,
      );
      updateRestaurantDto.restaurant_id = getObjectId(
        updateRestaurantDto.restaurant_id,
      );
      // ✅ END FIX
      // console.log('Duplicate Check Input:', {
      //   restaurant_id: updateRestaurantDto.restaurant_id,
      //   vendor_id: updateRestaurantDto.vendor_id,
      //   name: updateRestaurantDto.name,
      //   phone: updateRestaurantDto.phone,
      //   email: updateRestaurantDto.email,
      // });
      // ✅ START FIX: Better duplicate check (ignore same restaurant)
      const duplicate = await this.restaurantModel.findOne({
        $and: [
          {
            $or: [
              { name: updateRestaurantDto.name },
              { phone: updateRestaurantDto.phone },
              { email: updateRestaurantDto.email },
            ],
          },
          { _id: { $ne: getObjectId(updateRestaurantDto.restaurant_id) } }, // exclude same restaurant
          { vendor_id: getObjectId(updateRestaurantDto.vendor_id) }, // ✅ must be same vendor
        ],
      });

      // ✅ END FIX

      if (duplicate) {
        return 'ALREADY_EXIST';
      }

      // ✅ Parse location JSON string if needed
      if (
        updateRestaurantDto.location &&
        typeof updateRestaurantDto.location === 'string'
      ) {
        try {
          updateRestaurantDto.location = JSON.parse(
            updateRestaurantDto.location,
          );
        } catch (e) {
          console.warn('Invalid location JSON:', e.message);
        }
      }

      const { restaurant_id, vendor_id, ...updateFields } = updateRestaurantDto;

      updateFields.is_online = true; // keep restaurant online

      const updatedRestaurant = await this.restaurantModel.findOneAndUpdate(
        { _id: restaurant_id, vendor_id: vendor_id },
        { $set: updateFields },
        { new: true },
      );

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
        { $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true } },
        { $limit: 10 },
      ]);

      return freshData[0];
    } else {
      updateRestaurantDto.vendor_id = getObjectId(user_id);
      updateRestaurantDto.restaurant_id = getObjectId(
        updateRestaurantDto.restaurant_id,
      );
      // ✅ END FIX
      // console.log('Duplicate Check Input:', {
      //   restaurant_id: updateRestaurantDto.restaurant_id,
      //   vendor_id: updateRestaurantDto.vendor_id,
      //   name: updateRestaurantDto.name,
      //   phone: updateRestaurantDto.phone,
      //   email: updateRestaurantDto.email,
      // });
      // ✅ START FIX: Better duplicate check (ignore same restaurant of same vendor)
      const duplicate = await this.restaurantModel.findOne({
        $and: [
          {
            $or: [
              { name: updateRestaurantDto.name },
              { phone: updateRestaurantDto.phone },
              { email: updateRestaurantDto.email },
            ],
          },
          { _id: { $ne: getObjectId(updateRestaurantDto.restaurant_id) } }, // exclude same restaurant
          { vendor_id: getObjectId(updateRestaurantDto.vendor_id) }, // ✅ must be same vendor
        ],
      });

      if (duplicate) return 'ALREADY_EXIST';

      if (
        updateRestaurantDto.location &&
        typeof updateRestaurantDto.location === 'string'
      ) {
        try {
          updateRestaurantDto.location = JSON.parse(
            updateRestaurantDto.location,
          );
        } catch (e) {
          console.warn('Invalid location JSON:', e.message);
        }
      }

      const { restaurant_id, vendor_id, ...updateFields } = updateRestaurantDto;

      const requireApproval = true;

      if (requireApproval) {
        const restaurantData = await this.restaurantModel
          .findOne({ _id: restaurant_id })
          .lean();

        if (!restaurantData) return 'RESTAURANT_NOT_FOUND';

        await this.vendorRequestModel.create({
          vendor_id,
          restaurant_id,
          type: 'restaurant_profile',
          status: 'pending',
          request: {
            ...updateFields,
            name: updateRestaurantDto.name,
            phone: updateRestaurantDto.phone,
            email: updateRestaurantDto.email,
            address: updateRestaurantDto.address,
            veg_non_veg: updateRestaurantDto.veg_non_veg,
            date_of_founding: updateRestaurantDto.date_of_founding,
            minimum_order_value: updateRestaurantDto.minimum_order_value,
            landmark: updateRestaurantDto.landmark,
            gst_percentage: updateRestaurantDto.gst_percentage,
            restaurant_charge: updateRestaurantDto.restaurant_charge,
            minimum_order_preparation_time:
              updateRestaurantDto.minimum_order_preparation_time,
            location: updateRestaurantDto.location,
            is_online: false,
            assets: updateRestaurantDto.assets,
            extras: updateRestaurantDto.extras,
            banner: updateRestaurantDto.banner,
            reason_to_offline: updateRestaurantDto.reason_to_offline,
          },
        });

        await this.restaurantModel.updateOne(
          { _id: restaurant_id },
          { $set: { approval_request: 'pending' } },
        );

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
          { $limit: 1 },
        ]);

        return {
          statusFlag: 'REQUEST_CREATED_FOR_APPROVAL',
          data: freshData[0],
        };
      }

      updateFields.is_online = true;

      const updatedRestaurant = await this.restaurantModel.findOneAndUpdate(
        { _id: restaurant_id, vendor_id: vendor_id },
        { $set: updateFields },
        { new: true },
      );

      if (!updatedRestaurant) {
        return 'RESTAURANT_NOT_FOUND';
      }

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
        { $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true } },
        { $limit: 10 },
      ]);

      return freshData[0];
    }
  }

  // async update(
  //   updateRestaurantDto: UpdateRestaurantDto,
  //   user_id: string,
  //   user_type: string,
  // ) {
  //   if (user_type === 'admin') {
  //     updateRestaurantDto.vendor_id = getObjectId(
  //       updateRestaurantDto.vendor_id,
  //     );
  //     updateRestaurantDto.restaurant_id = getObjectId(
  //       updateRestaurantDto.restaurant_id,
  //     );

  //     // ✅ Check for duplicate restaurant by name, phone, or email
  //     const duplicate = await this.restaurantModel.findOne({
  //       $and: [
  //         {
  //           $or: [
  //             { name: updateRestaurantDto.name },
  //             { phone: updateRestaurantDto.phone },
  //             { email: updateRestaurantDto.email },
  //           ],
  //         },
  //         { _id: { $ne: updateRestaurantDto.restaurant_id } }, // Exclude self
  //       ],
  //     });

  //     if (duplicate) {
  //       return 'ALREADY_EXIST';
  //     }

  //     // ✅ Parse location JSON string if needed
  //     if (
  //       updateRestaurantDto.location &&
  //       typeof updateRestaurantDto.location === 'string'
  //     ) {
  //       try {
  //         updateRestaurantDto.location = JSON.parse(
  //           updateRestaurantDto.location,
  //         );
  //       } catch (e) {
  //         console.warn('Invalid location JSON:', e.message);
  //       }
  //     }

  //     // ✅ Extract only fields to update
  //     const { restaurant_id, vendor_id, ...updateFields } = updateRestaurantDto;

  //     // ✅ Log update fields for debugging
  //     console.log('Updating restaurant with fields:', updateFields);

  //     // ✅ START: Force is_online to true when updating any restaurant data
  //     updateFields.is_online = true;
  //     // ✅ END: Force is_online to true when updating any restaurant data

  //     // ✅ Perform DB update
  //     const updatedRestaurant = await this.restaurantModel.findOneAndUpdate(
  //       {
  //         _id: restaurant_id,
  //         vendor_id: vendor_id,
  //       },
  //       {
  //         $set: updateFields,
  //       },
  //       {
  //         new: true,
  //       },
  //     );

  //     // ✅ Re-fetch restaurant data with vendor info
  //     const freshData = await this.vendorModel.aggregate([
  //       { $match: { _id: getObjectId(user_id) } },
  //       {
  //         $lookup: {
  //           from: 'restaurants',
  //           localField: '_id',
  //           foreignField: 'vendor_id',
  //           as: 'restaurant',
  //         },
  //       },
  //       {
  //         $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true },
  //       },
  //       { $limit: 10 },
  //     ]);

  //     return freshData[0];
  //   } else {
  //     updateRestaurantDto.vendor_id = getObjectId(user_id);
  //     updateRestaurantDto.restaurant_id = getObjectId(
  //       updateRestaurantDto.restaurant_id,
  //     );

  //     // ✅ Duplicate check (name, phone, email) — only block if another vendor has same data
  //     const duplicate = await this.restaurantModel.findOne({
  //       $and: [
  //         {
  //           $or: [
  //             { name: updateRestaurantDto.name },
  //             { phone: updateRestaurantDto.phone },
  //             { email: updateRestaurantDto.email },
  //           ],
  //         },
  //         { _id: { $ne: updateRestaurantDto.restaurant_id } },
  //         { vendor_id: { $ne: updateRestaurantDto.vendor_id } }, // ✅ Only check other vendors
  //       ],
  //     });

  //     if (duplicate) return 'ALREADY_EXIST';

  //     // 🔁 Location JSON parse if string
  //     if (
  //       updateRestaurantDto.location &&
  //       typeof updateRestaurantDto.location === 'string'
  //     ) {
  //       try {
  //         updateRestaurantDto.location = JSON.parse(
  //           updateRestaurantDto.location,
  //         );
  //       } catch (e) {
  //         console.warn('Invalid location JSON:', e.message);
  //       }
  //     }

  //     const { restaurant_id, vendor_id, ...updateFields } = updateRestaurantDto;

  //     // 🔒 Policy: Control whether updates need approval
  //     const requireApproval = true;

  //     if (requireApproval) {
  //       // 🔁 Get existing restaurant data
  //       const restaurantData = await this.restaurantModel
  //         .findOne({ _id: restaurant_id })
  //         .lean();

  //       if (!restaurantData) return 'RESTAURANT_NOT_FOUND';

  //       // 🔁 Save to vendor request model for approval
  //       await this.vendorRequestModel.create({
  //         vendor_id,
  //         restaurant_id,
  //         type: 'restaurant_profile',
  //         status: 'pending',
  //         request: {
  //           ...updateFields,
  //           // add current fields if needed
  //           name: updateRestaurantDto.name,
  //           phone: updateRestaurantDto.phone,
  //           email: updateRestaurantDto.email,
  //           address: updateRestaurantDto.address,
  //           veg_non_veg: updateRestaurantDto.veg_non_veg,
  //           date_of_founding: updateRestaurantDto.date_of_founding,
  //           minimum_order_value: updateRestaurantDto.minimum_order_value,
  //           landmark: updateRestaurantDto.landmark,
  //           gst_percentage: updateRestaurantDto.gst_percentage,
  //           restaurant_charge: updateRestaurantDto.restaurant_charge,
  //           minimum_order_preparation_time:
  //             updateRestaurantDto.minimum_order_preparation_time,
  //           location: updateRestaurantDto.location,
  //           is_online: false,
  //           assets: updateRestaurantDto.assets,
  //           extras: updateRestaurantDto.extras,
  //           banner: updateRestaurantDto.banner,
  //           reason_to_offline: updateRestaurantDto.reason_to_offline,
  //         },
  //       });

  //       // 🔄 Update approval_request field on restaurant
  //       await this.restaurantModel.updateOne(
  //         { _id: restaurant_id },
  //         { $set: { approval_request: 'pending' } },
  //       );

  //       const freshData = await this.vendorModel.aggregate([
  //         { $match: { _id: getObjectId(user_id) } },
  //         {
  //           $lookup: {
  //             from: 'restaurants',
  //             localField: '_id',
  //             foreignField: 'vendor_id',
  //             as: 'restaurant',
  //           },
  //         },
  //         {
  //           $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true },
  //         },
  //         { $limit: 1 },
  //       ]);

  //       return {
  //         statusFlag: 'REQUEST_CREATED_FOR_APPROVAL',
  //         data: freshData[0], // 🔁 Renamed to "data" instead of "restaurant"
  //       };
  //     }

  //     // ✅ Direct update (if no approval needed)
  //     updateFields.is_online = true;

  //     const updatedRestaurant = await this.restaurantModel.findOneAndUpdate(
  //       { _id: restaurant_id, vendor_id: vendor_id },
  //       { $set: updateFields },
  //       { new: true },
  //     );

  //     // 🧼 Final safety check
  //     if (!updatedRestaurant) {
  //       return 'RESTAURANT_NOT_FOUND';
  //     }

  //     // 🔁 Fetch fresh vendor+restaurant data
  //     const freshData = await this.vendorModel.aggregate([
  //       { $match: { _id: getObjectId(user_id) } },
  //       {
  //         $lookup: {
  //           from: 'restaurants',
  //           localField: '_id',
  //           foreignField: 'vendor_id',
  //           as: 'restaurant',
  //         },
  //       },
  //       {
  //         $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true },
  //       },
  //       { $limit: 10 },
  //     ]);

  //     return freshData[0];
  //   }
  // }

  remove(id: number) {
    return `This action removes a #${id} restaurant`;
  }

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
  async getBanners(): Promise<Banner[]> {
    try {
      // const banners = await this.BannerModel.find()
      //   .sort({ createdAt: -1 })
      //   .lean();
      const banners = await this.BannerModel.find().lean();

      //return banners as Banner[];
      return banners as unknown as Banner[];
    } catch (error) {
      console.error('Error in getBanners:', error);
      throw new Error('Failed to fetch banners');
    }
  }

  // 📊 START: Dashboard Logic
  async getDashboardStats(restaurantId?: string, range: string = 'all') {
    try {
      const restaurantFilter = restaurantId
        ? { restaurant_id: new mongoose.Types.ObjectId(restaurantId) }
        : {};

      const orderStatuses = [
        'waiting_for_confirmation',
        'cooking',
        'packing_processing',
        'ready_to_pickup',
        'picked',
        'declined',
        'completed',
      ];

      const now = new Date();
      let startDate: Date | null = null;

      switch (range) {
        case 'week':
          startDate = new Date();
          startDate.setDate(now.getDate() - 7);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        case 'day':
          startDate = new Date();
          startDate.setHours(0, 0, 0, 0);
          break;
        case 'all':
        default:
          startDate = null;
          break;
      }

      const orderStatusMatch: any = { ...restaurantFilter };
      if (startDate) {
        orderStatusMatch.createdAt = { $gte: startDate };
      }

      const statusCounts = await this.foodOrderModel.aggregate([
        { $match: orderStatusMatch },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]);

      const statusCountMap = orderStatuses.reduce(
        (acc, status) => {
          const found = statusCounts.find((s) => s._id === status);
          acc[status] = found ? found.count : 0;
          return acc;
        },
        {} as Record<string, number>,
      );

      const totalTeamMember = await this.teamModel.countDocuments({});
      const totalDishes =
        await this.dishItemModel.countDocuments(restaurantFilter);

      const matchConditions: any = {
        ...restaurantFilter,
        status: { $in: ['completed', 'declined', 'canceled'] },
      };

      if (startDate) {
        matchConditions.createdAt = { $gte: startDate };
      }

      const aggregation = await this.foodOrderModel.aggregate([
        { $match: matchConditions },
        {
          $lookup: {
            from: 'restaurants',
            localField: 'restaurant_id',
            foreignField: '_id',
            as: 'restaurant_info',
          },
        },
        {
          $unwind: {
            path: '$restaurant_info',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $group: {
            _id: null,
            total_orders: { $sum: 1 },
            total_revenue: { $sum: '$total_amount' },
            gst_collection: { $sum: '$tax_amount' },
            restaurant_charge: { $sum: '$restaurant_charge_amount' },
            coupon_discount: { $sum: '$coupon_amount' },
            admin_share: { $sum: '$admin_pay_amt' },
            delivery_fee: { $sum: '$delivery_fee' },
            packing_fee: { $sum: '$packing_fee' },
            tds_collection: { $sum: '$tds_amount' },
            refundTotal: { $sum: '$refund_amt' },
            offer_applied_count: {
              $sum: { $cond: [{ $eq: ['$is_offer_applied', true] }, 1, 0] },
            },
            restaurant: { $first: '$restaurant_info' },
          },
        },
      ]);

      const stats = aggregation[0] || {
        total_orders: 0,
        total_revenue: 0,
        gst_collection: 0,
        restaurant_charge: 0,
        coupon_discount: 0,
        admin_share: 0,
        delivery_fee: 0,
        packing_fee: 0,
        offer_applied_count: 0,
        tds_collection: 0,
        refundTotal: 0,
        restaurant: {},
      };

      const matchConditioncheck: any = {
        ...restaurantFilter,
        status: {
          $in: [
            'waiting_for_confirmation',
            'cooking',
            'packing_processing',
            'ready_to_pickup',
          ],
        },
      };

      // Fetch order details
      const orderDetails = await this.foodOrderModel
        .find(matchConditioncheck)
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();

      // Collect all food_item_ids
      const allFoodItemIds = new Set<string>();
      orderDetails.forEach((order) => {
        const cartItems = order.cart_items || [];
        cartItems.forEach((ci: any) => {
          if (ci.food_item_id) {
            allFoodItemIds.add(ci.food_item_id.toString());
          }
        });
      });

      // Fetch food item details
      const foodItems = await this.dishItemModel
        .find({ _id: { $in: Array.from(allFoodItemIds) } })
        .select('_id name image veg_nonveg')
        .lean();

      const foodItemMap = new Map<string, any>();
      foodItems.forEach((item) => {
        foodItemMap.set(item._id.toString(), item);
      });

      // Enrich each order's cart_items
      const enrichedOrders = orderDetails.map((obj) => {
        const enrichedCartItems = (obj.cart_items || []).map((ci: any) => {
          const foodItem = foodItemMap.get(ci.food_item_id?.toString()) || {};
          return {
            ...ci,
            food_item_name: foodItem.name || null,
            food_item_image: foodItem.image || null,
            veg_nonveg: foodItem.veg_nonveg || null,
          };
        });
        return {
          ...obj,
          cart_items: enrichedCartItems,
        };
      });

      return {
        statusCode: 200,
        status: 'success',
        message: 'Dashboard data fetched successfully',
        data: {
          orders: {
            total: Object.values(statusCountMap).reduce((a, b) => a + b, 0),
            ...statusCountMap,
          },
          teamMembers: totalTeamMember,
          dishes: totalDishes,
          revenue: {
            total_orders: stats.total_orders,
            total_revenue: stats.total_revenue,
            gst_collection: stats.gst_collection,
            restaurant_charge_total: stats.restaurant_charge,
            coupon_discount_total: stats.coupon_discount,
            refundTotal: stats.refundTotal,
            tds_collection: stats.tds_collection,
            offer_applied_count: stats.offer_applied_count,
            restaurant_total_collection: stats.restaurant?.total_org_amt || 0,
          },
          orderDetails: enrichedOrders,
          total_impression: 0,
          total_visits: 0,
        },
      };
    } catch (error) {
      console.error('❌ Dashboard error:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Dashboard fetch failed',
      };
    }
  }

  // 📊 END: Dashboard Logic
}
