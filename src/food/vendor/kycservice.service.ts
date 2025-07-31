import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Vendor } from './entities/vendor.schema';
import mongoose, { Model } from 'mongoose';
import { VendorRequest } from '../vendor-requests/entities/vendorrequest.entity';
import { vendorWithRestaurant } from '../../common/utilities/500';
@Injectable()
export class KycService {
  constructor(
    @InjectModel(Vendor.name)
    private readonly vendorModel: Model<Vendor>,
    @InjectModel(VendorRequest.name)
    private readonly vendorRequestModel: Model<VendorRequest>,
  ) {}
  async updateKycDocumentDetail(updateKycDto, user_id, key, restaurant_id) {
    // =====  START: Check for existing pending requests with same key =====
    const existingRequest = await this.vendorRequestModel.findOne({
      vendor_id: new mongoose.Types.ObjectId(user_id),
      restaurant_id: new mongoose.Types.ObjectId(restaurant_id),
      type: key,
      status: { $in: ['pending', 'approved'] }, // optionally filter approved too
    });

    if (existingRequest) {
      // Mark the existing request as declined
      existingRequest.status = 'declined';
      await existingRequest.save();

      // Also update the vendor to set is_kyc_completed = false
      await this.vendorModel.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId(user_id) },
        {
          is_kyc_completed: false,
        },
      );
    }
    // =====  END =====

    //return updateKycDto
    if (typeof updateKycDto === 'string') {
      updateKycDto = { value: updateKycDto }; // Convert string to an object with a 'value' key (or another key as needed)
    }
    let data = await this.vendorModel.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(user_id),
      },
      {
        ...updateKycDto,
      },
      {
        new: true,
      },
    );

    let d = new this.vendorRequestModel({
      reference_id: new mongoose.Types.ObjectId(data._id.toString()),
      vendor_id: new mongoose.Types.ObjectId(user_id),
      restaurant_id: new mongoose.Types.ObjectId(restaurant_id),
      type: key,
      status: 'pending',
    });
    await d.save();
    return await vendorWithRestaurant(this.vendorModel, user_id);
  }
}
