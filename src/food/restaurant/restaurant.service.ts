import { Injectable } from '@nestjs/common';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { Restaurant } from './entities/restaurant.entity';
import { InjectModel } from '@nestjs/mongoose';
import mongoose,{Model} from "mongoose"
import { Vendor } from '../vendor/entities/vendor.schema';
import { getObjectId ,transformSpecifiedTimings} from 'src/common/utilities/500';

@Injectable()
export class RestaurantService {

    constructor(@InjectModel('Restaurant') private readonly restaurantModel:Model<Restaurant>,
    @InjectModel('Vendor') private readonly vendorModel:Model<Vendor>  
  ){

    }
  async create(createRestaurantDto: CreateRestaurantDto,user_id) {
    createRestaurantDto.vendor_id=new mongoose.Types.ObjectId(user_id)
    let data=await this.restaurantModel.findOne({
      $expr:{
        $or:[{name:createRestaurantDto.name},
             {phone:createRestaurantDto.phone},
             {email:createRestaurantDto.email}
        ]
      }
    }).exec();
    if(data){
      return "ALREADY_EXIST"
    }
    const createdRestaurant = new this.restaurantModel(createRestaurantDto);
    return createdRestaurant.save();
  }

  async updateRestaurantOnlineStatus(vendor_id,body){

     return await this.restaurantModel.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(body.restaurant_id),
      vendor_id:new mongoose.Types.ObjectId(vendor_id)
     },{
        $set:{is_online:body.is_online}
     },{
      $new:true
     })
  }
  async findAll() {
     return await this.restaurantModel.aggregate([
      {
        $lookup: {
          from: 'vendors', // Name of the Vendor collection
          localField: 'vendor_id', // Field in Restaurant collection
          foreignField: '_id', // Field in Vendor collection
          as: 'vendor', // Alias for the joined data
        },
      },
      {
        $unwind: {
          path: '$vendor',
          preserveNullAndEmptyArrays: true, // Keeps restaurants without a vendor
        },
      },
      { $sort: { createdAt: -1 } }, // Sorting by creation time
    ]);
    
  }

  async findOne(restaurant_id) {
     return await  this.restaurantModel.findOne({"_id":new mongoose.Types.ObjectId(restaurant_id)}).exec()
  }
 async  update(updateRestaurantDto: UpdateRestaurantDto,user_id) {
  updateRestaurantDto.vendor_id=new mongoose.Types.ObjectId(user_id)
  let data = await this.restaurantModel.findOne({
    $and: [
      {
        $or: [
          { name: updateRestaurantDto.name },
          { phone: updateRestaurantDto.phone },
          { email: updateRestaurantDto.email },
        ],
      },
      { _id: { $ne: getObjectId(updateRestaurantDto.restaurant_id) } },
    ],
  })
  .exec();
  if(data){
    return "ALREADY_EXIST"
  }
   return await this.restaurantModel.findOneAndUpdate({
    "_id":getObjectId(updateRestaurantDto.restaurant_id),
    "vendor_id":getObjectId(user_id)
   },{
    ...updateRestaurantDto
   },{
    new:true
   });


  }

  remove(id: number) {
    return `This action removes a #${id} restaurant`;
  }
  async addRestaurantTimings(restaurantId: string, newTimings: any,vendor_id) {
    // Fetch the existing restaurant timings
    let restaurant = await this.restaurantModel.findById(getObjectId(restaurantId)).exec();
    
    if (!restaurant) {
        throw new Error('Restaurant not found');
    }
    
    if (newTimings.is_all_day) {
        if (this.doTimeSlotsOverlap(restaurant.timings.all_days.timings, newTimings.all_days.timings)) {
             
              return "OVERLAP_FOUND";
          //            throw new Error('New all-day timings overlap with existing timings');
        }
    } else {
        // Check against specified days
        for (const day of Object.keys(newTimings.specified)) {
            const newSlots = newTimings.specified[day]?.timings;
            const existingSlots = restaurant.timings?.specified[day]?.timings || [];
            if (this.doTimeSlotsOverlap(existingSlots, newSlots)) {
              return "OVERLAP_FOUND";
            }
        }
    }
    restaurant.timings = newTimings;
    restaurant= transformSpecifiedTimings(restaurant)
    console.log(restaurant.timings.specified[0]);
   await restaurant.save();
   let data = await this.vendorModel.aggregate([
    {
      $match: { "_id": getObjectId(vendor_id) } // Match by order _id
    },
      {$lookup:{
        "from":"restaurants",
        "localField":"_id",
        "foreignField":"vendor_id",
        "as":"restaurant"
      }},
      {
        $unwind: { path: "$restaurant", preserveNullAndEmptyArrays: true } // Flatten the restaurant array
      },
      {
        $limit: 1 // Limit to one restaurant
      }
    ])

  return data[0]
    


}
async updateRestaurantTimings(data){
  const restaurant = await this.restaurantModel.findById(getObjectId(data.restaurant_id));
  if (data.is_all_day && data.day_of_week === 0) {
    if (restaurant.timings?.all_days) {
      const allDaysTimings = restaurant.timings.all_days.timings;
      if (allDaysTimings[data.index]) {
        allDaysTimings[data.index] = data.item;
      } else {
        throw new Error('Invalid index for all_days timings');
      }
    } else {
      throw new Error('all_days not found in timings');
    }
  }
  else if (!data.is_all_day && data.day_of_week !== 0) {
    if (restaurant.timings?.specified && restaurant.timings.specified[data.day_of_week]) {
      const specifiedTimings = restaurant.timings.specified[data.day_of_week].timings;
      if (specifiedTimings[data.index]) {
        specifiedTimings[data.index] = data.item;
      } else {
        throw new Error('Invalid index for specified timings');
      }
    } else {
      throw new Error(`No timings found for day_of_week ${data.day_of_week}`);
    }
  } else {
    throw new Error('Invalid data: Either is_all_day is true and day_of_week is not 0, or is_all_day is false and day_of_week is 0');
  }
 return  await restaurant.save();
}
  doTimeSlotsOverlap(existingSlots, newSlots): boolean {
   
    for (const newSlot of newSlots) {

      for (const existingSlot of existingSlots) {
          const newStart = new Date(`1970-01-01T${newSlot.open_times}:00Z`);  // Adding "Z" for UTC time
          const newEnd = new Date(`1970-01-01T${newSlot.close_time}:00Z`);
          const existingStart = new Date(`1970-01-01T${existingSlot.open_times}:00Z`);
          const existingEnd = new Date(`1970-01-01T${existingSlot.close_time}:00Z`);
          
          console.log(newStart.getTime(), newEnd.getTime(), existingStart.getTime(), existingEnd.getTime());
          
          if(newStart.getTime()==existingStart.getTime() && newEnd.getTime()==existingEnd.getTime() ){
              return false
          }
          if(newStart.getTime() < existingEnd.getTime() && newEnd.getTime() > existingStart.getTime()) {
            console.log("Overlap found!");
            return true; // Overlap found
        }
      }
  }
    return false; // No overlap
}
}
