import { Injectable } from '@nestjs/common';
import { CreateVendorRequestDto } from './dto/create-vendor-request.dto';
import { UpdateVendorRequestDto } from './dto/update-vendor-request.dto';
import { InjectModel } from '@nestjs/mongoose';
import mongoose,{ Model } from 'mongoose';
import { VendorRequest } from './entities/vendorrequest.entity';

@Injectable()
export class VendorRequestService {
  constructor(
    @InjectModel(VendorRequest.name) private readonly vendorRequestModel: Model<VendorRequest>
  ) {}
  create(createVendorRequestDto: CreateVendorRequestDto,user_id) {
    const {  restaurant_id, type, status } = createVendorRequestDto;

    const newRequest = new this.vendorRequestModel({
      //reference_id: new mongoose.Types.ObjectId(reference_id),  // Creating ObjectId
      vendor_id: new mongoose.Types.ObjectId(user_id),  // Assuming vendor_id comes from the logged-in user's ID
      restaurant_id: new mongoose.Types.ObjectId(restaurant_id),  // Creating ObjectId
      type,
      status,
    });
  }

  async findAll() {
   return await this.vendorRequestModel.find({}).exec()
  }

  findOne(id: number) {

  }

  update(id: number, updateRequestDto: UpdateVendorRequestDto) {

  }

  remove(id: number) {

  }
}
