import { Inject, Injectable } from '@nestjs/common';
import { CreateVendorRequestDto } from './dto/create-vendor-request.dto';
import { UpdateVendorRequestDto } from './dto/update-vendor-request.dto';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { VendorRequest } from './entities/vendorrequest.entity';
import { Vendor } from '../vendor/entities/vendor.schema';
import { VendorProfileDto } from '../vendor/dto/vendor-profile.dto';
import { plainToInstance } from 'class-transformer';
import { getObjectId } from 'src/common/utilities/500';
import { Restaurant } from '../restaurant/entities/restaurant.entity';
import { title } from 'process';

@Injectable()
export class VendorRequestService {
  constructor(
    @InjectModel(VendorRequest.name)
    private readonly vendorRequestModel: Model<VendorRequest>,
    @Inject('FIREBASE_CUSTOMER') private readonly firebaseCustomer,
    @Inject('FIREBASE_RIDER') private readonly firebaseRider,
    @Inject('FIREBASE_VENDOR') private readonly firebaseVendor,
    @InjectModel('Restaurant')
    private readonly restaurantModel: Model<Restaurant>,

    @InjectModel(Vendor.name) private readonly vendorModel: Model<Vendor>,
  ) {}
  create(createVendorRequestDto: CreateVendorRequestDto, user_id) {
    const { restaurant_id, type, status } = createVendorRequestDto;

    const newRequest = new this.vendorRequestModel({
      //reference_id: new mongoose.Types.ObjectId(reference_id),  // Creating ObjectId
      vendor_id: new mongoose.Types.ObjectId(user_id), // Assuming vendor_id comes from the logged-in user's ID
      restaurant_id: new mongoose.Types.ObjectId(restaurant_id), // Creating ObjectId
      type,
      status,
    });
  }

  async findAll(vendor_id: string | null) {
    const match: any = {};
    if (vendor_id) {
      match.vendor_id = getObjectId(vendor_id); // Filter only for vendor
    }

    return await this.vendorRequestModel.aggregate([
      { $match: match },
      {
        $lookup: {
          from: 'restaurants',
          localField: 'restaurant_id',
          foreignField: '_id',
          as: 'restaurant',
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
        $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true },
      },
      {
        $unwind: { path: '$vendor', preserveNullAndEmptyArrays: true },
      },
      {
        $sort: { createdAt: -1 },
      },
    ]);
  }

  async findOne(id) {
    return await this.vendorRequestModel.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(id),
        },
      },
      {
        $lookup: {
          from: 'restaurants', // Name of the target collection (restaurants)
          localField: 'restaurant_id', // The field in the current collection (vendor_requests)
          foreignField: '_id', // The field in the 'restaurants' collection that matches
          as: 'restaurant', // The alias name for the joined documents
        },
      },
      {
        $lookup: {
          from: 'vendors', // Name of the target collection (vendors)
          localField: 'vendor_id', // The field in the current collection (vendor_requests)
          foreignField: '_id', // The field in the 'vendors' collection that matches
          as: 'vendor', // The alias name for the joined documents
        },
      },
      {
        $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true }, // Optional, if you want to flatten the result
      },
      {
        $unwind: { path: '$vendor', preserveNullAndEmptyArrays: true }, // Optional, if you want to flatten the result
      },
    ]);
  }

  // async update(body) {
  //   const allowedTypes = [
  //     'fssai_detail',
  //     'pan_detail',
  //     'gstn_detail',
  //     'bank_detail',
  //     'restaurant_profile',
  //   ];

  //   const disallowedTypes = [
  //     'profile_update',
  //     'menu_item_update',
  //     'food_item_update',
  //   ];

  //   const vendorId = new mongoose.Types.ObjectId(body.vendor_id);

  //   if (disallowedTypes.includes(body.type)) {
  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       message: 'No changes can be applied, currently not setup',
  //       data: null,
  //     };
  //   }

  //   let updatedVendor: any = null;

  //   // Only update vendor model if allowed type
  //   if (allowedTypes.includes(body.type)) {
  //     const updateSet: any = {
  //       [`${body.type}.status`]: body.status,
  //     };
  //     const updateUnset: any = {};

  //     // Set or unset reason field
  //     if (body.reason) {
  //       updateSet[`${body.type}.reason`] = body.reason;
  //     } else {
  //       updateUnset[`${body.type}.reason`] = '';
  //     }

  //     const updateQuery: any = {
  //       $set: updateSet,
  //     };

  //     if (Object.keys(updateUnset).length > 0) {
  //       updateQuery.$unset = updateUnset;
  //     }

  //     updatedVendor = await this.vendorModel.findOneAndUpdate(
  //       { _id: vendorId },
  //       updateQuery,
  //       { new: true },
  //     );

  //     if (body.type === 'restaurant_profile') {
  //       const vendorRequest = await this.vendorRequestModel.findById(
  //         body.request_id,
  //       );
  //       const restaurant = await this.restaurantModel.findOneAndUpdate(
  //         { _id: body.restaurant_id },
  //         {
  //           $set: {
  //             approval_request: body.status,
  //             name: vendorRequest.request.name,
  //             description: vendorRequest.request.about,
  //             address: vendorRequest.request.address,
  //             phone: vendorRequest.request.phone,
  //             email: vendorRequest.request.email,
  //             date_of_founding: vendorRequest.request.date_of_founding,
  //             veg_non_veg: vendorRequest.request.veg_non_veg,
  //             minimum_order_value: vendorRequest.request.minimum_order_value,
  //             minimum_order_preparation_time:
  //               vendorRequest.request.minimum_order_preparation_time,
  //             gst_percentage: vendorRequest.request.gst_percentage,
  //             restaurant_charge: vendorRequest.request.restaurant_charge,
  //             admin_commission: vendorRequest.request.admin_commission,
  //             banner: vendorRequest.request.banner,
  //             assets: vendorRequest.request.assets,
  //             landmark: vendorRequest.request.landmark,
  //             location: {
  //               type: 'Point',
  //               coordinates: vendorRequest.request.location.coordinates,
  //             },
  //           },
  //         },
  //         { new: true },
  //       );
  //     }
  //   }

  //   // Prepare request model update
  //   const requestSet: any = {
  //     status: body.status,
  //     reason: body.reason ?? null,
  //   };
  //   const requestUnset: any = {};

  //   if (body.reason) {
  //     requestSet.reason = body.reason;
  //   } else {
  //     requestUnset.reason = '';
  //   }

  //   const requestQuery: any = {
  //     $set: requestSet,
  //   };

  //   if (Object.keys(requestUnset).length > 0) {
  //     requestQuery.$unset = requestUnset;
  //   }

  //   const updatedRequest = await this.vendorRequestModel.findOneAndUpdate(
  //     {
  //       _id: new mongoose.Types.ObjectId(body.request_id),
  //       vendor_id: vendorId,
  //     },
  //     requestQuery,
  //     { new: true },
  //   );

  //   // Re-check all KYC status
  //   const freshVendor = await this.vendorModel.findOne({ _id: vendorId });

  //   const allKycApproved =
  //     freshVendor?.fssai_detail?.status === 'approved' &&
  //     freshVendor?.pan_detail?.status === 'approved' &&
  //     freshVendor?.gstn_detail?.status === 'approved' &&
  //     freshVendor?.bank_detail?.status === 'approved';
  //   // freshVendor?.restaurant_profile?.status === 'approved';

  //   await this.vendorModel.updateOne(
  //     { _id: vendorId },
  //     {
  //       $set: {
  //         is_kyc_completed: allKycApproved,
  //       },
  //     },
  //   );

  //   await this.sendVendorNotification(
  //     body.vendor_id,
  //     body.type,
  //     body.status,
  //     body.reason,
  //   );

  //   return {
  //     statusCode: 200,
  //     status: 'success',
  //     message: 'Request status updated successfully',
  //     data: updatedRequest,
  //   };
  // }

  async update(body) {
    const allowedTypes = [
      'fssai_detail',
      'pan_detail',
      'gstn_detail',
      'bank_detail',
      'restaurant_profile',
    ];

    const disallowedTypes = [
      'profile_update',
      'menu_item_update',
      'food_item_update',
    ];

    const vendorId = new mongoose.Types.ObjectId(body.vendor_id);

    if (disallowedTypes.includes(body.type)) {
      return {
        statusCode: 200,
        status: 'success',
        message: 'No changes can be applied, currently not setup',
        data: null,
      };
    }

    let updatedVendor: any = null;

    if (allowedTypes.includes(body.type)) {
      const updateSet: any = {
        [`${body.type}.status`]: body.status,
      };

      const updateQuery: any = {
        $set: updateSet,
      };

      // Handle reason conditionally to avoid conflict
      if (
        body.reason !== undefined &&
        body.reason !== null &&
        body.reason !== ''
      ) {
        updateSet[`${body.type}.reason`] = body.reason;
      } else {
        updateQuery.$unset = {
          [`${body.type}.reason`]: '',
        };
      }

      updatedVendor = await this.vendorModel.findOneAndUpdate(
        { _id: vendorId },
        updateQuery,
        { new: true },
      );

      // If updating restaurant_profile, update restaurant model from vendor request
      if (body.type === 'restaurant_profile') {
        const vendorRequest = await this.vendorRequestModel.findById(
          body.request_id,
        );
        const restData = await this.restaurantModel.findById({
          _id: body.restaurant_id,
        });
        await this.restaurantModel.findOneAndUpdate(
          { _id: body.restaurant_id },
          {
            $set: {
              approval_request: body.status,
              name: vendorRequest.request.name || restData?.name,
              about: vendorRequest.request.about || restData?.about,
              address: vendorRequest.request.address || restData?.address,
              phone: vendorRequest.request.phone || restData?.phone,
              email: vendorRequest.request.email || restData?.email,
              date_of_founding:
                vendorRequest.request.date_of_founding ||
                restData?.date_of_founding,
              veg_non_veg:
                vendorRequest.request.veg_non_veg || restData?.veg_non_veg,
              minimum_order_value:
                vendorRequest.request.minimum_order_value ||
                restData?.minimum_order_value,
              minimum_order_preparation_time:
                vendorRequest.request.minimum_order_preparation_time ||
                restData?.minimum_order_preparation_time,
              gst_percentage:
                vendorRequest.request.gst_percentage ||
                restData?.gst_percentage,
              restaurant_charge:
                vendorRequest.request.restaurant_charge ||
                restData?.restaurant_charge,
              admin_commission:
                vendorRequest.request.admin_commission ||
                restData?.admin_commission,
              banner: vendorRequest.request.banner || restData?.banner,
              assets: vendorRequest.request.assets || restData?.assets,
              landmark: vendorRequest.request.landmark || restData?.landmark,
              location: {
                type: 'Point',
                coordinates: vendorRequest.request.location?.coordinates ||
                  restData?.location?.coordinates || [0, 0],
              },
            },
          },
          { new: true },
        );
      }
    }

    // Update vendorRequestModel
    const requestQuery: any = {
      $set: {
        status: body.status,
      },
    };

    if (
      body.reason !== undefined &&
      body.reason !== null &&
      body.reason !== ''
    ) {
      requestQuery.$set.reason = body.reason;
    } else {
      requestQuery.$unset = {
        reason: '',
      };
    }

    const updatedRequest = await this.vendorRequestModel.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(body.request_id),
        vendor_id: vendorId,
      },
      requestQuery,
      { new: true },
    );

    // Re-check all KYC status
    const freshVendor = await this.vendorModel.findOne({ _id: vendorId });

    const allKycApproved =
      freshVendor?.fssai_detail?.status === 'approved' &&
      freshVendor?.pan_detail?.status === 'approved' &&
      freshVendor?.gstn_detail?.status === 'approved' &&
      freshVendor?.bank_detail?.status === 'approved';
    // restaurant_profile is not included in KYC completion check

    await this.vendorModel.updateOne(
      { _id: vendorId },
      {
        $set: {
          is_kyc_completed: allKycApproved,
        },
      },
    );

    if (body.type === 'restaurant_profile') {
      await this.restaurantModel.updateOne(
        { vendor_id: vendorId },
        {
          $set: {
            approval_request: body.status,
          },
        },
      );
    }

    await this.sendVendorNotification(
      body.vendor_id,
      body.type,
      body.status,
      body.reason,
    );

    return {
      statusCode: 200,
      status: 'success',
      message: 'Request status updated successfully',
      data: updatedRequest,
    };
  }

  async sendVendorNotification(
    vendorId: string,
    type: string,
    status: string,
    reason?: string,
  ) {
    try {
      const vendor = await this.vendorModel.findById(vendorId).lean();
      if (!vendor) {
        console.log(`❌ Vendor not found with ID: ${vendorId}`);
        return;
      }

      if (!vendor.fcm_token) {
        console.log(`❌ FCM token missing for vendor ID: ${vendorId}`);
        return;
      }

      let titleMsg = '';
      let bodyMsg = '';

      switch (type) {
        case 'fssai_detail':
          titleMsg = 'Vendor KYC Update';
          bodyMsg = `FSSAI details have been ${status}`;
          break;
        case 'pan_detail':
          titleMsg = 'Vendor KYC Update';
          bodyMsg = `PAN details have been ${status}`;
          break;
        case 'gstn_detail':
          titleMsg = 'Vendor KYC Update';
          bodyMsg = `GSTN details have been ${status}`;
          break;
        case 'bank_detail':
          titleMsg = 'Vendor KYC Update';
          bodyMsg = `Bank details have been ${status}`;
          break;
        case 'restaurant_profile':
          titleMsg = 'Restaurant profile';
          bodyMsg = `Restaurant profile has been ${status}`;
          break;
        case 'profile_update':
        case 'menu_item_update':
        case 'food_item_update':
          bodyMsg = `No changes applied. This section is not yet set up.`;
          break;
        default:
          bodyMsg = `Update on type: ${type} with status: ${status}`;
      }

      if (status === 'declined' && reason) {
        bodyMsg += `. Reason: ${reason}`;
      }

      // Optional: remove sensitive/large fields before sending
      const { password, ...safeVendor } = vendor;

      const message = {
        notification: {
          title: titleMsg,
          body: bodyMsg,
        },
        data: {
          route:
            type === 'restaurant_profile'
              ? 'restProfileUpdate'
              : 'kycDetailsUpdate',
          type,
          status,
          reason: reason || '',
          notification_data: JSON.stringify(safeVendor),
        },
        token: vendor.fcm_token,
        android: {
          priority: 'high',
          notification: {
            icon: 'ic_launcher',
            color: '#FF5733',
          },
        },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              alert: { title: titleMsg, body: bodyMsg },
              'content-available': 1,
            },
          },
        },
      };

      console.log('📨 Sending message:', message);

      const response = await this.firebaseVendor.messaging().send(message);

      console.log(
        `✅ Notification sent successfully to vendor ID: ${vendorId}`,
      );
    } catch (error) {
      console.error(`❌ Error sending notification`, error);
    }
  }

  async remove(request_id) {
    return await this.vendorRequestModel.deleteOne(
      {
        _id: getObjectId(request_id),
      },
      {
        new: true,
      },
    );
  }

  // service
  async vendorWiseRequests(vendor_id: string) {
    const vendorRequests = await this.vendorRequestModel.aggregate([
      {
        // Match both ObjectId and string stored vendor_id
        $match: {
          $or: [
            { vendor_id: getObjectId(vendor_id) },
            { vendor_id: vendor_id }, // in case stored as string
          ],
        },
      },
      {
        $sort: { createdAt: -1 },
      },
      {
        $lookup: {
          from: 'vendors',
          localField: 'vendor_id',
          foreignField: '_id',
          as: 'vendor',
          pipeline: [
            {
              $project: {
                _id: 1,
                name: 1,
                email: 1,
                phone: 1,
                bank_detail: 1,
                fssai_detail: 1,
                pan_detail: 1,
                gstn_detail: 1,
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: 'restaurants',
          localField: 'restaurant_id',
          foreignField: '_id',
          as: 'restaurant',
          pipeline: [
            {
              $project: {
                _id: 1,
                name: 1,
                address: 1,
                phone: 1,
              },
            },
          ],
        },
      },
    ]);

    return vendorRequests;
  }
}
