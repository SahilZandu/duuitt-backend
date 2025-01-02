import { Injectable } from '@nestjs/common';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { Restaurant } from './entities/restaurant.entity';
import { InjectModel } from '@nestjs/mongoose';
import mongoose,{Model} from "mongoose"
import { getObjectId } from 'src/common/utilities/500';
@Injectable()
export class RestaurantService {

    constructor(@InjectModel('Restaurant') private readonly restaurantModel:Model<Restaurant>){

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
     return await this.restaurantModel.find().sort({createdAt:-1}).exec()
  }

  async findOne(restaurant_id) {
     return await  this.restaurantModel.findOne({"_id":new mongoose.Types.ObjectId(restaurant_id)}).exec()
  }
 async  update(updateRestaurantDto: UpdateRestaurantDto,user_id) {
  updateRestaurantDto.vendor_id=new mongoose.Types.ObjectId(user_id)
  let data = await this.restaurantModel
  .findOne({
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
}
