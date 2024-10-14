import { Injectable } from '@nestjs/common';
import { Order } from './schema/order.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { _500_error } from 'src/common/utilities/500';
import { RidersService } from 'src/riders/riders.service';
@Injectable()
export class CommonService{
    constructor(
        @InjectModel('Order') private readonly Order:Model<Order>,
      ) {}
       async recentOrder(user_id,body){
         return await this.Order.findOne({"customer_id":new mongoose.Types.ObjectId(user_id),
         order_type:body.type}).select('-customer_feedback -rider_feedback -parcel_otp -rejected_by_riders -rating_to_rider -customer_cancel_order -reason_of_cancellation').sort({ createdAt: -1 })
       }
 async TrackOrders(user_id, order_id,tracking_id){
//    this.Order.find({
//     "_id":new mongoose.Types.ObjectId(user_id),
    
//    })
}      
}