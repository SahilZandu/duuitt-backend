import { Injectable } from '@nestjs/common';
import { ObjectId } from 'mongodb';
import { Parcelorder} from './schemas/parcel-order.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
@Injectable()
export class ParcelOrdersService {
  constructor(
    @InjectModel("Parcelorder") private parcelordermodel: Model<Parcelorder>
  ) {}
  async create(createParcelOrderDto:any, request) {
    try {
      console.log(createParcelOrderDto)
     let obj = { ...createParcelOrderDto, customer_id: request.user.id,status:"pending" };
       console.log("data to be saved ", obj) 
     let data=  await new this.parcelordermodel({"data":"hello","abc":"abc data"}).save();
      //   console.log("final data----",data);
      //  data= await data.save();
      //  console.log("saved data--",data)
       return data
      } catch (error) {
      console.log(error);
    }
  }
  findAll() {
    return `This action returns all parcelOrders`;
  }
  findOne(id: number) {
    return `This action returns a #${id} parcelOrder`;
  }

  async update(id: string, updateParcelOrderDto: any) {
    // const parcel = await this.parcelOrderRepositiory.preload({
    //   _id: new ObjectId(id),
    //   ...updateParcelOrderDto,
    // });
    // await this.parcelOrderRepositiory.save(parcel);
    //return parcel;
  }
  remove(id: number) {
    return `This action removes a #${id} parcelOrder`;
  }
  async cancelOrder(cancelParcelOrderDto: any, request) {
    // return await this.parcelOrderRepositiory.update(
    //   {
    //     _id: new ObjectId(cancelParcelOrderDto.parcel_id),
    //     customer_id: request.user.id,
    //   },
    //   { ...cancelParcelOrderDto },
    // );
  }
  async orderDetail(id:any) {
    try {
      // let data = await this.parcelOrderRepositiory.findOne(
      //    {where: { _id: new ObjectId(id) },
      //    relations:['parcel']
      //   }
      //  );
      //  console.log("order detail", data);
      // return data;
    } catch (error) {}
  }
}
