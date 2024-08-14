import { Injectable } from '@nestjs/common';
import { UpdateParcelDto } from './dto/update-parcel.dto';
import { Parcel } from './schemas/parcel.schema';
import { CustomerService } from '../customer/customer.service';
import { ObjectId } from 'mongodb';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
@Injectable()
export class ParcelService {
  constructor() {}
  @InjectModel('Parcel')
  private readonly parcel: Model<Parcel>;
  async create(createParcelDto: any, request: any) {
    try {
      const data = await new this.parcel(createParcelDto).save();
      return data;
    } catch (error) {
      console.log(error);
    }
  }

  findAll() {
    return `This action returns all parcel`;
  }

  findOne(id: number) {
    return `This action returns a #${id} parcel`;
  }

  update(id: number, updateParcelDto: UpdateParcelDto) {
    return `This action updates a #${id} parcel`;
  }

  remove(id: number) {
    return `This action removes a #${id} parcel`;
  }
}
