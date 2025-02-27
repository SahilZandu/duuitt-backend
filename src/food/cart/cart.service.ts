import { Injectable } from '@nestjs/common';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Cart } from './entities/cart.entity';
import { Model } from 'mongoose';
import { getObjectId } from 'src/common/utilities/500';
import { DishItem } from '../dish-items/entities/dish-item.entity';
@Injectable()
export class CartService {
  constructor(
    @InjectModel('Cart') private readonly cartModel: Model<Cart>,
    @InjectModel('DishItem') private readonly dishItemModel: Model<DishItem>,
  ) {}

  async create(createCartDto: CreateCartDto, user_id) {
    createCartDto.restaurant_id = getObjectId(createCartDto.restaurant_id);
    createCartDto.user_id = getObjectId(user_id);
    const cart = await this.cartModel
      .findOne({
        user_id: createCartDto.user_id,
        restaurant_id: createCartDto.restaurant_id,
      })
      .exec();
    if (cart) {
      return { key: 'CART_ALREADY_EXISTS' };
    }
    if (!createCartDto.cart_items || createCartDto.cart_items.length === 0) {
      return { key: 'EMPTY_CART' };
    }
    let itemTotal = 0;
    createCartDto.cart_items.forEach((item, index) => {
      itemTotal =
        (itemTotal +
          (Number(item.food_item_price) +
            (item.varient_price ? Number(item.varient_price) : 0) +
            (item.add_on_amount ? Number(item.add_on_amount) : 0))) *
        Number(item.quantity);
      itemTotal = Number(itemTotal);
      createCartDto.cart_items[index].food_item_id = getObjectId(
        createCartDto.cart_items[index].food_item_id,
      );
    });

    let totalAddOnPrice = 0;
    createCartDto.cart_items.forEach((item: any) => {
      item?.selected_add_on?.forEach((addOn) => {
        totalAddOnPrice += Number(addOn.addon_price);
      });
    });
    itemTotal += totalAddOnPrice;

    const expired = [];
    createCartDto.cart_items.forEach(async (item, index) => {
      const data = await this.dishItemModel.findOne({
        _id: createCartDto.cart_items[index].food_item_id,
        in_strock: true,
        status: true,
      });
      if (!data) {
        expired.push(createCartDto.cart_items[index].food_item_id);
      }
    });
    if (expired && expired.length > 0) {
      return {
        key: 'EXPIRED_ITEMS',
        expired_items: expired,
      };
    }
    console.log('itemTotal -- ', itemTotal);
    createCartDto.sub_total = itemTotal;
    createCartDto.grand_total = itemTotal;
    const data = new this.cartModel({ ...createCartDto });
    return await data.save();
  }

  findAll() {
    return `This action returns all cart`;
  }

  async findOne(user_id) {
    const data = await this.cartModel.aggregate([
      {
        $match: {
          user_id: getObjectId(user_id),
        },
      },
      {
        $lookup: {
          from: 'dish-item',
          localField: 'cart_items.food_item_id',
          foreignField: '_id',
          as: 'food_item',
        },
      },
      {
        $lookup: {
          from: 'restaurants',
          localField: 'restaurant_id',
          foreignField: '_id',
          as: 'restaurant',
        },
      },
      {
        $unwind: {
          path: '$restaurant',
          preserveNullAndEmptyArrays: true, // Includes documents where 'tags' is null or empty
        },
      },
    ]);
    if (data && data[0]) {
      const food = data[0].food_item;
      data[0].food_item = [];
      for (let i = 0; i < data[0].cart_items.length; i++) {
        for (let j = 0; j < food.length; j++) {
          if (
            data[0].cart_items[i].food_item_id.toString() ==
            food[j]._id.toString()
          ) {
            food[j].quantity = data[0].cart_items[i].quantity;
            data[0].food_item.push(food[j]);
            break;
          }
        }
      }
    }
    const modifiedSelectedAddOn = data?.[0]?.cart_items?.map((item) => {
      return {
        food_item_id: item.food_item_id,
        selected_add_on: item.selected_add_on,
      };
    });
    // deleting selected_add_on from cart_items
    data?.[0]?.cart_items?.forEach((item) => {
      delete item.selected_add_on;
    });
    const modifiedDFoodItem = data?.[0]?.food_item?.map((item) => {
      modifiedSelectedAddOn?.forEach((addOn) => {
        if (item._id.toString() === addOn.food_item_id.toString()) {
          item.selected_add_on = addOn.selected_add_on;
        }
      });
      return {
        ...item,
        selling_price: data[0]?.cart_items?.find(
          (cartItem) =>
            cartItem.food_item_id.toString() === item._id.toString(),
        ).food_item_price,
      };
    });
    const modifiedData = {
      ...data?.[0],
      food_item: modifiedDFoodItem,
    };
    return data ? modifiedData : null;
  }

  async update(updateCartDto: UpdateCartDto) {
    try {
      const existingCart = await this.cartModel.findOne({
        _id: getObjectId(updateCartDto.cart_id),
      });

      if (!existingCart) {
        return 'CART_NOT_FOUND';
      }

      if (updateCartDto.cart_items.length < 1) {
        const cart = await this.cartModel
          .findOneAndDelete({ _id: getObjectId(updateCartDto.cart_id) })
          .exec();
        if (cart) {
          return 'CART_DELETED';
        }
      }

      let itemTotal = 0;
      updateCartDto.cart_items.forEach((item, index) => {
        itemTotal =
          (itemTotal +
            (Number(item.food_item_price) +
              (item.varient_price ? Number(item.varient_price) : 0) +
              (item.add_on_amount ? Number(item.add_on_amount) : 0))) *
          Number(item.quantity);
        updateCartDto.cart_items[index].food_item_id = getObjectId(
          updateCartDto.cart_items[index].food_item_id,
        );
      });

      let totalAddOnPrice = 0;
      updateCartDto.cart_items.forEach((item: any) => {
        item?.selected_add_on?.forEach((addOn) => {
          console.log(
            '🚀 ~ CartService ~ item?.selected_add_on?.forEach ~ addOn:',
            addOn,
          );
          totalAddOnPrice += Number(addOn.addon_price);
        });
      });
      itemTotal += totalAddOnPrice;

      if (
        updateCartDto.selected_add_on &&
        updateCartDto.selected_add_on.add_on_items
      ) {
        // checking if selected_add_on is not a blank object
        const addOnItems = updateCartDto.selected_add_on.add_on_items;
        addOnItems.forEach((addOn) => {
          totalAddOnPrice += Number(addOn.addon_price);
        });
      }
      return 'Ok';
      existingCart.cart_items.forEach((item) => {
        if (item?.selected_add_on && item?.selected_add_on?.length > 0) {
          item.selected_add_on.forEach((addOn) => {
            totalAddOnPrice += Number(addOn.addon_price);
          });
        }
      });

      itemTotal = Number(itemTotal);
      updateCartDto.sub_total = itemTotal + totalAddOnPrice;
      updateCartDto.grand_total = itemTotal + totalAddOnPrice;

      const modifiedPayload = updateCartDto?.cart_items?.map((item: any) => {
        let selectedAddOn;

        if (item._id) {
          // If item has _id, use its own selected_add_on
          selectedAddOn = item.selected_add_on;
        } else if (
          updateCartDto.selected_add_on &&
          item.food_item_id.toString() ===
            updateCartDto.selected_add_on.food_item_id
        ) {
          // If food_item_id matches with selected_add_on in payload
          selectedAddOn = updateCartDto.selected_add_on.add_on_items;
        } else {
          // Get existing selected_add_on from DB
          const existingItem = existingCart?.cart_items?.find(
            (cartItem) =>
              cartItem.food_item_id.toString() === item.food_item_id.toString(),
          );
          selectedAddOn = existingItem?.selected_add_on;
        }

        return {
          food_item_id: item.food_item_id,
          food_item_price: item.food_item_price,
          quantity: item.quantity,
          selected_add_on: selectedAddOn,
        };
      });

      return await this.cartModel.findOneAndUpdate(
        {
          restaurant_id: getObjectId(updateCartDto.restaurant_id),
          _id: getObjectId(updateCartDto.cart_id),
        },
        {
          $set: {
            cart_items: modifiedPayload,
            sub_total: updateCartDto.sub_total,
            grand_total: updateCartDto.grand_total,
          },
        },
        {
          new: true,
        },
      );
    } catch (error) {
      return error;
    }
  }

  async remove(cart_id) {
    return await this.cartModel
      .findOneAndDelete({ _id: getObjectId(cart_id) })
      .exec();
  }
}
