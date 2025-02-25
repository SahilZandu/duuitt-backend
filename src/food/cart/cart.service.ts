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

  async create(createCartDto: CreateCartDto, user_id: string) {
    const userId = getObjectId(user_id);
    const restaurantId = getObjectId(createCartDto.restaurant_id);

    const existingCart = await this.cartModel.findOne({
      user_id: userId,
      restaurant_id: restaurantId,
    });

    if (existingCart) {
      return { key: 'CART_ALREADY_EXISTS' };
    }

    if (!createCartDto.cart_items?.length) {
      return { key: 'EMPTY_CART' };
    }

    const processedCartItems = createCartDto.cart_items.map((item) => ({
      ...item,
      selected_add_on: item.selected_add_on || [],
      food_item_id: getObjectId(item.food_item_id),
    }));

    const expiredItems = await this.validateCartItems(processedCartItems);
    if (expiredItems.length) {
      return {
        key: 'EXPIRED_ITEMS',
        expired_items: expiredItems,
      };
    }

    const totals = this.calculateTotals(processedCartItems);

    const cart = new this.cartModel({
      ...createCartDto,
      user_id: userId,
      restaurant_id: restaurantId,
      cart_items: processedCartItems,
      ...totals,
    });

    return await cart.save();
  }

  async findAll() {
    return 'this metod is not implemented yet';
  }

  async findOne(user_id: string) {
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
          preserveNullAndEmptyArrays: true,
        },
      },
    ]);

    // const modifiedData = this.replaceAddOnItems(data?.[0]);

    return data?.[0] || null;
  }

  private replaceAddOnItems(cartData) {
    if (!cartData?.selected_add_on || !cartData?.food_item) {
      return cartData; // Return unchanged if necessary is missing
    }

    // Create a map of addon items by their _id for quick lookup
    const addOnMap = new Map();

    cartData.food_item.forEach((foodItem) => {
      if (foodItem.addon) {
        foodItem.addon.forEach((group) => {
          group.addon.forEach((addOn) => {
            addOnMap.set(addOn._id, { name: addOn.name, price: addOn.price });
          });
        });
      }
    });

    // Replace add_on_items inside selected_add_on
    cartData.selected_add_on = cartData.selected_add_on.map((selected) => {
      return {
        ...selected,
        add_on_items: selected.add_on_items.map((id) => addOnMap.get(id) || id),
      };
    });

    return cartData;
  }

  async update(updateCartDto: UpdateCartDto) {
    if (!updateCartDto?.cart_items?.length) {
      const cart = await this.cartModel
        .findOneAndDelete({
          user_id: getObjectId(updateCartDto.user_id),
          restaurant_id: getObjectId(updateCartDto.restaurant_id),
        })
        .exec();
      return cart ? 'CART_DELETED' : null;
    }

    const processedCartItems = updateCartDto.cart_items.map((item) => ({
      ...item,
      food_item_id: getObjectId(item.food_item_id),
    }));

    const totals = this.calculateTotals(processedCartItems);

    // Remove empty add-on items
    if (updateCartDto.selected_add_on) {
      updateCartDto.selected_add_on = updateCartDto.selected_add_on.filter(
        (item) => item.add_on_items.length > 0,
      );

      // If no add-ons remain, remove the field
      if (updateCartDto.selected_add_on.length === 0) {
        delete updateCartDto.selected_add_on;
      }
    }

    const expiredItems = await this.validateCartItems(updateCartDto.cart_items);
    if (expiredItems.length > 0) {
      throw new Error(
        `The following items are expired or out of stock: ${expiredItems.join(', ')}`,
      );
    }

    return await this.cartModel
      .findOneAndUpdate(
        {
          restaurant_id: getObjectId(updateCartDto.restaurant_id),
          _id: getObjectId(updateCartDto.cart_id),
        },
        {
          $set: {
            ...updateCartDto,
            selected_add_on: updateCartDto.selected_add_on
              ? updateCartDto.selected_add_on
              : [],
            cart_items: processedCartItems,
            ...totals,
          },
        },
        { new: true },
      )
      .exec();
  }

  private calculateTotals(cartItems: any[]) {
    const total = cartItems.reduce((sum, item) => {
      const itemTotal =
        (Number(item.food_item_price) +
          (item.varient_price ? Number(item.varient_price) : 0) +
          (item.add_on_amount ? Number(item.add_on_amount) : 0)) *
        Number(item.quantity);
      return sum + itemTotal;
    }, 0);

    return {
      sub_total: total,
      grand_total: total,
    };
  }

  private async validateCartItems(cartItems: any[]) {
    const expiredItems = [];
    for (const item of cartItems) {
      const isValid = await this.dishItemModel.findOne({
        _id: item.food_item_id,
        in_stock: true,
        status: true,
      });
      if (!isValid) {
        expiredItems.push(item.food_item_id);
      }
    }
    return expiredItems;
  }

  async remove(cart_id: string) {
    return await this.cartModel
      .findOneAndDelete({ _id: getObjectId(cart_id) })
      .exec();
  }
}
