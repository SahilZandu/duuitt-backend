import { Injectable } from '@nestjs/common';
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

  async update(body) {
    if (body.type == 'profile_update') {
      return await this.vendorModel.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(body.vendor_id),
        },
        {
          $set: { ...body },
        },
        {
          new: true,
        },
      );
    } else {
      let st = false;
      if (body.status == 'approved') {
        st = true;
      }
      console.log(body, st);
      await this.vendorModel.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(body.vendor_id),
        },
        {
          $set: { [`${body.type}.completed`]: st },
        },
        {
          new: true,
        },
      );
    }
    let data = await this.vendorRequestModel.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(body.request_id),
        vendor_id: new mongoose.Types.ObjectId(body.vendor_id),
      },
      {
        status: body.status,
      },
      {
        new: true,
      },
    );

    return data;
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
