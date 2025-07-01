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

@Injectable()
export class VendorRequestService {
  constructor(
    @InjectModel(VendorRequest.name)
    private readonly vendorRequestModel: Model<VendorRequest>,
    @Inject('FIREBASE_CUSTOMER') private readonly firebaseCustomer,
    @Inject('FIREBASE_RIDER') private readonly firebaseRider,
    @Inject('FIREBASE_VENDOR') private readonly firebaseVendor,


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

  async findAll(vendor_id) {
    let match: any = {};
    if (vendor_id) {
      match._id = getObjectId(vendor_id);
    }
    return await this.vendorRequestModel.aggregate([
      {
        $match: match,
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
      {
        $sort: { createdAt: -1 }, // Replace 'createdAt' with the field you want to sort by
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
  //   if (body.type == 'profile_update') {
  //     return await this.vendorModel.findOneAndUpdate(
  //       {
  //         _id: new mongoose.Types.ObjectId(body.vendor_id),
  //       },
  //       {
  //         $set: { ...body },
  //       },
  //       {
  //         new: true,
  //       },
  //     );
  //   } else {
  //     let st = false;
  //     if (body.status == 'approved') {
  //       st = true;
  //     }
  //     console.log(body, st);
  //     await this.vendorModel.findOneAndUpdate(
  //       {
  //         _id: new mongoose.Types.ObjectId(body.vendor_id),
  //       },
  //       {
  //         $set: { [`${body.type}.completed`]: st },
  //       },
  //       {
  //         new: true,
  //       },
  //     );
  //   }
  //   let data = await this.vendorRequestModel.findOneAndUpdate(
  //     {
  //       _id: new mongoose.Types.ObjectId(body.request_id),
  //       vendor_id: new mongoose.Types.ObjectId(body.vendor_id),
  //     },
  //     {
  //       status: body.status,
  //     },
  //     {
  //       new: true,
  //     },
  //   );

  //   return data;
  // }
/*  Date 23/6/2025 code commneted  by vicky */
  // async update(body) {
  //   const allowedTypes = [
  //     'fssai_detail',
  //     'pan_detail', 
  //     'gstn_detail',
  //     'bank_detail',
  //   ];

  //   const disallowedTypes = [
  //     'profile_update',
  //     'menu_item_update',
  //     'food_item_update',
  //   ];

  //   const vendorId = new mongoose.Types.ObjectId(body.vendor_id);

  //   // Handle disallowed types with a friendly message
  //   if (disallowedTypes.includes(body.type)) {
  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       message: 'No changes can be applied, currently not setup',
  //       data: null,
  //     };
  //   }

  //   let updatedVendor: any = null;

  //   // Allow only defined types to update on vendor table
  //   if (allowedTypes.includes(body.type)) {
  //     updatedVendor = await this.vendorModel.findOneAndUpdate(
  //       { _id: vendorId },
  //       {
  //         $set: {
  //           [`${body.type}.status`]: body.status,
  //         },
  //       },
  //       { new: true },
  //     );
  //   }

  //   // Always update request model
  //   const updatedRequest = await this.vendorRequestModel.findOneAndUpdate(
  //     {
  //       _id: new mongoose.Types.ObjectId(body.request_id),
  //       vendor_id: vendorId,
  //     },
  //     {
  //       $set: {
  //         status: body.status,
  //       },
  //     },
  //     { new: true },
  //   );

  //   // Re-fetch the latest vendor to check all KYC fields
  //   const freshVendor = await this.vendorModel.findOne({ _id: vendorId });

  //   const allKycApproved =
  //     freshVendor?.fssai_detail?.status === 'approved' &&
  //     freshVendor?.pan_detail?.status === 'approved' &&
  //     freshVendor?.gstn_detail?.status === 'approved' &&
  //     freshVendor?.bank_detail?.status === 'approved';

  //   // Update is_kyc_completed field accordingly
  //   await this.vendorModel.updateOne(
  //     { _id: vendorId },
  //     {
  //       $set: {
  //         is_kyc_completed: allKycApproved,
  //         // fcm_token:
  //         //   'fGibhARdR_mwz5QsRLj9Gi:APA91bEnpMGRrGdA_IeL_vieTun7QRONxdEY-YNKYXmTe-vVSgq8MrfefHrAQXDnlnJvRpXpmAyy-b2LhVAcQOC9eusA5_lH04Z0GgJ1SuMUAA1QTeIT71I',
  //       },
  //     },
  //   );
  //   // ✅ Send notification
  //   await this.sendVendorNotification(body.vendor_id, body.type, body.status);

  //   return {
  //     statusCode: 200,
  //     status: 'success',
  //     message: 'Request status updated successfully',
  //     data: updatedRequest,
  //   };
  // }

  // async sendVendorNotification(vendorId: string, type: string, status: string) {
  //   try {
  //     const vendor = await this.vendorModel.findById(vendorId);
  //     if (!vendor) {
  //       console.log(`❌ Vendor not found with ID: ${vendorId}`);
  //       return;
  //     }

  //     if (!vendor.fcm_token) {
  //       console.log(`❌ FCM token missing for vendor ID: ${vendorId}`);
  //       return;
  //     }

  //     let title = 'Vendor KYC Update';
  //     let bodyMsg = '';

  //     switch (type) {
  //       case 'fssai_detail':
  //         bodyMsg = `FSSAI details have been ${status}`;
  //         break;
  //       case 'pan_detail':
  //         bodyMsg = `PAN details have been ${status}`;
  //         break;
  //       case 'gstn_detail':
  //         bodyMsg = `GSTN details have been ${status}`;
  //         break;
  //       case 'bank_detail':
  //         bodyMsg = `Bank details have been ${status}`;
  //         break;
  //       case 'profile_update':
  //       case 'menu_item_update':
  //       case 'food_item_update':
  //         bodyMsg = `No changes applied. This section is not yet set up.`;
  //         break;
  //       default:
  //         bodyMsg = `Update on type: ${type} with status: ${status}`;
  //     }

  //     const message = {
  //       notification: {
  //         title,
  //         body: bodyMsg,
  //       },
  //       token: vendor.fcm_token,
  //     };

  //     const response = await this.firebaseRider.messaging().send(message);

  //     // console.log(
  //     //   `✅ Notification sent successfully to vendor ID: ${vendorId}`,
  //     // );
  //     // console.log(`📨 Firebase response:`, response);
  //   } catch (error) {
  //     console.error(
  //       `❌ Error sending notification to vendor ID: ${vendorId}`,
  //       error,
  //     );
  //   }
  // }

  async update(body) {
    const allowedTypes = [
      'fssai_detail',
      'pan_detail',
      'gstn_detail',
      'bank_detail',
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
  
    // Only update vendor model if allowed type
    if (allowedTypes.includes(body.type)) {
      const updateSet: any = {
        [`${body.type}.status`]: body.status,
      };
      const updateUnset: any = {};
  
      // Set or unset reason field
      if (body.status === 'declined' && body.reason) {
        updateSet[`${body.type}.reason`] = body.reason;
      } else {
        updateUnset[`${body.type}.reason`] = "";
      }
  
      const updateQuery: any = {
        $set: updateSet,
      };
  
      if (Object.keys(updateUnset).length > 0) {
        updateQuery.$unset = updateUnset;
      }
  
      updatedVendor = await this.vendorModel.findOneAndUpdate(
        { _id: vendorId },
        updateQuery,
        { new: true },
      );
    }
  
    // Prepare request model update
    const requestSet: any = {
      status: body.status,
    };
    const requestUnset: any = {};
  
    if (body.status === 'declined' && body.reason) {
      requestSet.reason = body.reason;
    } else {
      requestUnset.reason = "";
    }
  
    const requestQuery: any = {
      $set: requestSet,
    };
  
    if (Object.keys(requestUnset).length > 0) {
      requestQuery.$unset = requestUnset;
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
  
    await this.vendorModel.updateOne(
      { _id: vendorId },
      {
        $set: {
          is_kyc_completed: allKycApproved,
        },
      },
    );
  
    await this.sendVendorNotification(body.vendor_id, body.type, body.status, body.reason);
  
    return {
      statusCode: 200,
      status: 'success',
      message: 'Request status updated successfully',
      data: updatedRequest,
    };
  }
  

  async sendVendorNotification(vendorId: string, type: string, status: string, reason?: string) {
    try {
      const vendor = await this.vendorModel.findById(vendorId);
      if (!vendor) {
        console.log(`❌ Vendor not found with ID: ${vendorId}`);
        return;
      }

      if (!vendor.fcm_token) {
        console.log(`❌ FCM token missing for vendor ID: ${vendorId}`);
        return;
      }

      let title = 'Vendor KYC Update';
      let bodyMsg = '';

      switch (type) {
        case 'fssai_detail':
          bodyMsg = `FSSAI details have been ${status}`;
          if (status === 'declined' && reason) {
            bodyMsg += `. Reason: ${reason}`;
          }
          break;
        case 'pan_detail':
          bodyMsg = `PAN details have been ${status}`;
          if (status === 'declined' && reason) {
            bodyMsg += `. Reason: ${reason}`;
          }
          break;
        case 'gstn_detail':
          bodyMsg = `GSTN details have been ${status}`;
          if (status === 'declined' && reason) {
            bodyMsg += `. Reason: ${reason}`;
          }
          break;
        case 'bank_detail':
          bodyMsg = `Bank details have been ${status}`;
          if (status === 'declined' && reason) {
            bodyMsg += `. Reason: ${reason}`;
          }
          break;
        case 'profile_update':
        case 'menu_item_update':
        case 'food_item_update':
          bodyMsg = `No changes applied. This section is not yet set up.`;
          break;
        default:
          bodyMsg = `Update on type: ${type} with status: ${status}`;
          if (status === 'declined' && reason) {
            bodyMsg += `. Reason: ${reason}`;
          }
      }

      const message = {
        notification: {
          title,
          body: bodyMsg,
        },
        token: vendor.fcm_token,
      };

      const response = await this.firebaseVendor.messaging().send(message);

      // console.log(
      //   `✅ Notification sent successfully to vendor ID: ${vendorId}`,
      // );
      // console.log(`📨 Firebase response:`, response);
    } catch (error) {
      console.error(
        `❌ Error sending notification to vendor ID: ${vendorId}`,
        error,
      );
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
}
