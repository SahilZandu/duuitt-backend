import { Injectable } from '@nestjs/common';
import { UpdateParcelDto } from './dto/update-parcel.dto';
import { Parcel } from './schema/parcel.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
@Injectable()
export class ParcelService {
  constructor(
  @InjectModel('Parcel') private readonly Parcel:Model<Parcel>
  ) {}
  async create(createParcelDto: any, request: any) {
    try {
        let data=await  new this.Parcel({...createParcelDto,"customer_id":request.user.id}).save()
       return await data;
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
  async detail(id,request){
    // console.log("detail id ",id)
    //  let data2=await this.Parcel.findOne({"_id":id});
    const objectId =new mongoose.Types.ObjectId(id)
    let data=await this.Parcel.aggregate([{$match: 
      { _id:objectId,customer_id:request.user.id}},
      {
        $lookup:{"from":"parcelorders","localField":'_id',"foreignField":'parcel_id',"as":'relatedOrders'}
      }
    ]).exec();
      console.log("reurned data ",data)
    return data
  }

}
