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
    async updateKycDocumentDetail(updateKycDto,user_id,key){
      updateKycDto[key].completed=false
      return  await this.vendorModel.findOneAndUpdate({
        "_id":new mongoose.Types.ObjectId(user_id)
      },{
         ...updateKycDto
      },{
        new:true
      })

    }

}
