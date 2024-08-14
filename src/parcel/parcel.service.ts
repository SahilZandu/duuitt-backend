import { Injectable } from '@nestjs/common';
import { UpdateParcelDto } from './dto/update-parcel.dto';
import { Parcel, ParcelSchema } from './schemas/parcel.schema';
import { CustomerService } from '../customer/customer.service';
import { ObjectId } from 'mongodb';
import { InjectModel } from '@nestjs/mongoose';
import mongoose,{ Model } from 'mongoose';
@Injectable()
export class ParcelService {
  constructor(
  ///@InjectModel('Parcel') private readonly parcel:Model<ParcelDocument>
  ) {}
  async create(createParcelDto: any, request: any) {
    try {
      const data = await Parcel.create({
       // _id:new ObjectId(),
        weight: 100,
        type: 'test parcel',
        quantity: 1,
        customer_id: new ObjectId('66b5b8bc32f0625bf37c03b1'), // Ensure this ID is valid
        // Include other fields if necessary
      });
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
