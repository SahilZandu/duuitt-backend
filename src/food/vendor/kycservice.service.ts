import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Vendor } from './entities/vendor.schema';
import mongoose,{ Model } from 'mongoose';
import { VendorRequest } from '../vendor-requests/entities/vendorrequest.entity';
@Injectable()
export class KycService {
  constructor(    @InjectModel(Vendor.name)
  private readonly vendorModel: Model<Vendor>, 
  @InjectModel(VendorRequest.name)
  private readonly vendorRequestModel:Model<VendorRequest>
){}
    async updateKycDocumentDetail(updateKycDto,user_id,key,restaurant_id){
     
      //return updateKycDto
      if (typeof updateKycDto === 'string') {
        updateKycDto = { value: updateKycDto }; // Convert string to an object with a 'value' key (or another key as needed)
      }
        let data=  await this.vendorModel.findOneAndUpdate({
          "_id":new mongoose.Types.ObjectId(user_id)
        },{
           ...updateKycDto
        },{
          new:true
        })
  
        let d=new this.vendorRequestModel({
          "reference_id":new mongoose.Types.ObjectId(data._id.toString()),
          "vendor_id":new mongoose.Types.ObjectId(user_id),
          "restaurant_id":new mongoose.Types.ObjectId(restaurant_id),
          "type":key,
          "status":"pending"
        })
        await d.save();
        return  await this.vendorModel.aggregate([
          {
            $match: { "_id": new mongoose.Types.ObjectId(user_id) } // Match by order _id
          },
            {$lookup:{
              "from":"restaurants",
              "localField":"_id",
              "foreignField":"vendor_id",
              "as":"restaurants"
            }},
{
    $unwind: {
      path: "$restaurants",
      preserveNullAndEmptyArrays: true // In case the vendor has no restaurants
    }
  }          ])
      

    }

}
