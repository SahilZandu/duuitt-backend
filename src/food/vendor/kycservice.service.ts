import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Vendor } from './entities/vendor.schema';
import mongoose,{ Model } from 'mongoose';
@Injectable()
export class KycService {
  constructor(    @InjectModel(Vendor.name)
  private readonly vendorModel: Model<Vendor>, ){}
    async updateKycDocumentDetail(updateKycDto,user_id,key){
      updateKycDto[key].completed=true
       console.log(updateKycDto);
      return  await this.vendorModel.findOneAndUpdate({
        "_id":new mongoose.Types.ObjectId(user_id)
      },{
         ...updateKycDto
      },{
        new:true
      })

    }

}
