import { Injectable } from '@nestjs/common';
import { UpdateParcelDto } from './dto/update-parcel.dto';
import { Parcel } from './schema/parcel.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import {getDistance} from "src/common/utilities/locationService"
@Injectable()
export class ParcelService {
  constructor(
  @InjectModel('Parcel') private readonly Parcel:Model<Parcel>
  ) {}
  async create(createParcelDto: any, request: any) {

        let detail=createParcelDto.billing_detail;
        console.log("detail----",detail)
         let amount=((detail.delivery_fee+detail.platform_fee-detail.discount)*detail.gst)/100;
         createParcelDto.total_amount=amount;
        console.log("test",createParcelDto); 
        let data=await  new this.Parcel({...createParcelDto,"customer_id":request.user.id}).save()
        return await data;
    
  }

  findAll() {
    return `This action returns all parcel`;
  }

  async findOne(id: string,customer_id) {
    return await this.Parcel.findById({"_id":new mongoose.Types.ObjectId(id),"id":customer_id})
  }

  update(id: number, updateParcelDto: UpdateParcelDto) {
    return `This action updates a #${id} parcel`;
  }

  remove(id: number) {
    return `This action removes a #${id} parcel`;
  }
  async detail(id,request){
    return await this.Parcel.aggregate([{$match: 
      { _id:new mongoose.Types.ObjectId(id),customer_id:new mongoose.Types.ObjectId(request.user.id)}},
      {
        $lookup:{"from":"parcelorders","localField":'_id',"foreignField":'parcel_id',"as":'relatedOrders'}
      }]).exec();
     
  }
  async ParcelsOfUser(id,type,limit: number = 10, page: number = 1){
    const skip = (page - 1) * limit;
    let match={};

    if(type=='customer'){
      match={"customer_id":new mongoose.Types.ObjectId(id)}
    }
    else{
      match={"rider_id":new mongoose.Types.ObjectId(id)}
    }

    let parcels= await this.Parcel.aggregate([
      {$match:{"customer_id":new mongoose.Types.ObjectId(id)}},
      {
        $lookup:{'from':"parcelorders","localField":"customer_id","foreignField":"customer_id","as":"parcelOrders"}
      },
     { $skip: skip },
     { $limit: limit }
    ]).exec();
    const total = await this.Parcel
      .countDocuments({ isDeleted: false })
      .exec();
      return {
        parcels,
        total,
        page,
        totalPages: Math.ceil(total / limit),
      };
  }
  async riderAcceptOrder(riderAcceptOrderDto,rider_id){
    return await this.Parcel.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(riderAcceptOrderDto.parcel_id)},{
      $set:{"rider_id":new mongoose.Types.ObjectId(rider_id),
            "status":riderAcceptOrderDto.status}
     })
  }
  async UpdateOrderStatus(id,rider_id,status){
    return await this.Parcel.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(id),
       "rider_id":new mongoose.Types.ObjectId(rider_id)
     },{
       $set:{ "status":status }
     })
   }  
async getRemainingDistence(lat1,lng1,lat2,lng2){

  let data= await getDistance(lat1,lng1,lat2,lng2)
 return Math.round((data))
}  

}
