import { Injectable } from '@nestjs/common';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { InjectModel } from '@nestjs/mongoose';
import {Cart} from "./entities/cart.entity"
import { Model } from 'mongoose';
import { getObjectId } from 'src/common/utilities/500';
@Injectable()
export class CartService {
   constructor(@InjectModel('Cart') private readonly cartModel:Model<Cart> ){}
   async create(createCartDto: CreateCartDto,user_id) {
    createCartDto.restaurant_id=getObjectId(createCartDto.restaurant_id)
    createCartDto.user_id=getObjectId(createCartDto.user_id);
    const cart = await this.cartModel.findOne({ user_id: createCartDto.user_id, 
      restaurant_id: createCartDto.restaurant_id }).exec();
      if(cart){
        createCartDto.cart_items.forEach((item,index) => {
          const itemTotal = (item.food_item_price + (item.varient_price || 0) + (item.add_on_amount || 0)) * item.quantity;
          item.sub_total = itemTotal;
          item.grand_total = itemTotal; 
          createCartDto.cart_items[index].food_item_id=getObjectId(createCartDto.cart_items[index].food_item_id)
        });

       return  await this.cartModel.findOneAndUpdate({
          "restaurant_id":createCartDto.restaurant_id,
          "cart_id":getObjectId(createCartDto.cart_id),
          "user_id":createCartDto.user_id
        },{
          $set:{...createCartDto}
        },{
          new:true
        })
      }
    if (!createCartDto.cart_items || createCartDto.cart_items.length === 0) {
      return "EMPTY_CART";
    }
    createCartDto.cart_items.forEach((item,index) => {
      const itemTotal = (item.food_item_price + (item.varient_price || 0) + (item.add_on_amount || 0)) * item.quantity;
      item.sub_total = itemTotal;
      item.grand_total = itemTotal; 
      createCartDto.cart_items[index].food_item_id=getObjectId(createCartDto.cart_items[index].food_item_id)
    });
  let data=new this.cartModel({...createCartDto});
       return await data.save();
  }

  findAll() {
    return `This action returns all cart`;
  }

  async findOne(restaurant_id,user_id) {
    
  //  return  await this.cartModel.findOne({
  //     "restaurant_id":getObjectId(restaurant_id),
  //     "user_id":getObjectId(user_id)
  //   }).exec()
     return await this.cartModel.aggregate([
      {
        $unwind: "$cart_items", // Unwind the array to process each item separately
      },
      {
        $lookup:{
          "from":"dish-item",
          "localField":"cart_items.food_item_id",
          "foreignField":"_id",
          "as":"food_item"
        }
      },
      
     ])
  }

  update(id: number, updateCartDto: UpdateCartDto) {
    return `This action updates a #${id} cart`;
  }

  remove(id: number) {
    return `This action removes a #${id} cart`;
  }
}
