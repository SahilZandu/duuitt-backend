import { Injectable } from '@nestjs/common';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Cart } from './entities/cart.entity';
import { Model, Types } from 'mongoose';
import { getObjectId } from 'src/common/utilities/500';
import { DishItem } from '../dish-items/entities/dish-item.entity';
import { Restaurant } from '../restaurant/entities/restaurant.entity';
@Injectable()
export class CartService {
  constructor(
    @InjectModel('Cart') private readonly cartModel: Model<Cart>,
    @InjectModel('DishItem') private readonly dishItemModel: Model<DishItem>,
    @InjectModel('Restaurant')
    private readonly restaurantModel: Model<Restaurant>,
  ) {}

  // async create(createCartDto: CreateCartDto, user_id) {
  //   createCartDto.restaurant_id = getObjectId(createCartDto.restaurant_id);
  //   createCartDto.user_id = getObjectId(user_id);
  //   createCartDto.offer_id = getObjectId(createCartDto.offer_id);
  //   const cart = await this.cartModel
  //     .findOne({
  //       user_id: createCartDto.user_id,
  //       restaurant_id: createCartDto.restaurant_id,
  //     })
  //     .exec();
  //   if (cart) {
  //     return { key: 'CART_ALREADY_EXISTS' };
  //   }
  //   if (!createCartDto.cart_items || createCartDto.cart_items.length === 0) {
  //     return { key: 'EMPTY_CART' };
  //   }
  //   let itemTotal = 0;
  //   // createCartDto.cart_items.forEach((item, index) => {
  //   //   itemTotal =
  //   //     (itemTotal +
  //   //       (Number(item.food_item_price) +
  //   //         (item.varient_price ? Number(item.varient_price) : 0) +
  //   //         (item.add_on_amount ? Number(item.add_on_amount) : 0))) *
  //   //     Number(item.quantity);
  //   //   itemTotal = Number(itemTotal);
  //   //   createCartDto.cart_items[index].food_item_id = getObjectId(
  //   //     createCartDto.cart_items[index].food_item_id,
  //   //   );
  //   // });
  //   // 🔽 NEW CODE START: Assign _id to each cart item
  //   createCartDto.cart_items = createCartDto.cart_items.map((item, index) => {
  //     const food_item_id = getObjectId(item.food_item_id);

  //     itemTotal =
  //       (itemTotal +
  //         (Number(item.food_item_price) +
  //           (item.varient_price ? Number(item.varient_price) : 0) +
  //           (item.add_on_amount ? Number(item.add_on_amount) : 0))) *
  //       Number(item.quantity);

  //     return {
  //       ...item,
  //       _id: new Types.ObjectId(), // Auto assign _id to cart item
  //       food_item_id,
  //     };
  //   });
  //   // 🔼 NEW CODE END

  //   let totalAddOnPrice = 0;
  //   createCartDto.cart_items.forEach((item: any) => {
  //     item?.selected_add_on?.forEach((addOn) => {
  //       totalAddOnPrice += Number(addOn.addon_price);
  //     });
  //   });
  //   itemTotal += totalAddOnPrice;

  //   const expired = [];
  //   createCartDto.cart_items.forEach(async (item, index) => {
  //     const data = await this.dishItemModel.findOne({
  //       _id: createCartDto.cart_items[index].food_item_id,
  //       in_strock: true,
  //       status: true,
  //     });
  //     if (!data) {
  //       expired.push(createCartDto.cart_items[index].food_item_id);
  //     }
  //   });
  //   if (expired && expired.length > 0) {
  //     return {
  //       key: 'EXPIRED_ITEMS',
  //       expired_items: expired,
  //     };
  //   }
  //   createCartDto.sub_total = itemTotal;
  //   createCartDto.grand_total = itemTotal;
  //   // const data = new this.cartModel({ ...createCartDto });
  //   // return await data.save();
  //   const newCart = new this.cartModel({ ...createCartDto });
  //   const savedCart = await newCart.save();

  //   const restaurant = await this.restaurantModel
  //     .findById(createCartDto.restaurant_id)
  //     .select(
  //       '_id vendor_id name about address phone email veg_non_veg minimum_order_value is_online timings gst_percentage restaurant_charge minimum_order_preparation_time',
  //     )
  //     .lean();
  //   const finalCart = { ...savedCart.toObject(), restaurant };

  //   return finalCart;
  // }

  async create(createCartDto: CreateCartDto, user_id) {
    // Convert incoming IDs to ObjectId
    createCartDto.restaurant_id = getObjectId(createCartDto.restaurant_id);
    createCartDto.user_id = getObjectId(user_id);
    // createCartDto.offer_id = getObjectId(createCartDto.offer_id);
    createCartDto.offer_id =
      createCartDto.offer_id && createCartDto.offer_id !== ''
        ? getObjectId(createCartDto.offer_id)
        : null;

    // Check if cart already exists for the user and restaurant
    const cart = await this.cartModel
      .findOne({
        user_id: createCartDto.user_id,
        restaurant_id: createCartDto.restaurant_id,
      })
      .exec();

    if (cart) {
      return { key: 'CART_ALREADY_EXISTS' };
    }

    // Validate cart_items array
    if (!createCartDto.cart_items || createCartDto.cart_items.length === 0) {
      return { key: 'EMPTY_CART' };
    }

    let itemTotal = 0;

    // 🔽 NEW CODE START: Assign _id and calculate price per item
    createCartDto.cart_items = createCartDto.cart_items.map((item) => {
      const food_item_id = getObjectId(item.food_item_id);

      const itemPrice =
        (Number(item.food_item_price) +
          (item.varient_price ? Number(item.varient_price) : 0) +
          (item.add_on_amount ? Number(item.add_on_amount) : 0)) *
        Number(item.quantity);

      itemTotal += itemPrice;

      return {
        ...item,
        _id: new Types.ObjectId(),
        food_item_id,
      };
    });
    // 🔼 NEW CODE END

    // Calculate selected add-on price total
    let totalAddOnPrice = 0;
    createCartDto.cart_items.forEach((item: any) => {
      item?.selected_add_on?.forEach((addOn) => {
        totalAddOnPrice += Number(addOn.addon_price);
      });
    });

    itemTotal += totalAddOnPrice;

    // Check for expired/unavailable items
    const expired: Types.ObjectId[] = [];

    await Promise.all(
      createCartDto.cart_items.map(async (item) => {
        const dish = await this.dishItemModel.findOne({
          _id: item.food_item_id,
        });

        if (!dish || !dish.in_stock || !dish.status) {
          console.log(`❌ Unavailable item: ${item.food_item_id}`, {
            exists: !!dish,
            in_stock: dish?.in_stock,
            status: dish?.status,
          });

          expired.push(item.food_item_id);
        }
      }),
    );

    if (expired.length > 0) {
      return {
        key: 'EXPIRED_ITEMS',
        expired_items: expired,
      };
    }

    // Set totals
    createCartDto.sub_total = itemTotal;
    createCartDto.grand_total = itemTotal;

    // Save cart
    const newCart = new this.cartModel({ ...createCartDto });
    const savedCart = await newCart.save();

    // Fetch restaurant info
    const restaurant = await this.restaurantModel
      .findById(createCartDto.restaurant_id)
      .select(
        '_id vendor_id name about address phone email veg_non_veg minimum_order_value is_online timings gst_percentage restaurant_charge minimum_order_preparation_time',
      )
      .lean();

    // Attach restaurant details to response
    const finalCart = {
      ...savedCart.toObject(),
      restaurant,
    };

    return finalCart;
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
      {
        $lookup: {
          from: 'offers',
          localField: 'offer_id',
          foreignField: '_id',
          as: 'offer',
        },
      },
      {
        $unwind: {
          path: '$offer',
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

  // async update(updateCartDto: UpdateCartDto) {
  //   try {
  //     const existingCart = await this.cartModel.findOne({
  //       _id: getObjectId(updateCartDto.cart_id),
  //     });

  //     if (!existingCart) {
  //       return 'CART_NOT_FOUND';
  //     }

  //     if (updateCartDto.cart_items.length < 1) {
  //       const cart = await this.cartModel
  //         .findOneAndDelete({ _id: getObjectId(updateCartDto.cart_id) })
  //         .exec();
  //       if (cart) {
  //         return 'CART_DELETED';
  //       }
  //     }

  //     // Get full dish items data
  //     const dishItems = await this.dishItemModel.find({
  //       _id: {
  //         $in: updateCartDto.cart_items.map((item) =>
  //           getObjectId(item.food_item_id),
  //         ),
  //       },
  //     });

  //     // Format cart items with full dish data
  //     const formattedCartItems = updateCartDto.cart_items.map(
  //       (cartItem: any) => {
  //         const dishItem = dishItems.find(
  //           (dish) => dish._id.toString() === cartItem.food_item_id.toString(),
  //         );

  //         let selectedAddOn;
  //         if (cartItem._id) {
  //           selectedAddOn = cartItem.selected_add_on;
  //         } else if (
  //           updateCartDto.selected_add_on &&
  //           cartItem.food_item_id.toString() ===
  //             updateCartDto.selected_add_on.food_item_id
  //         ) {
  //           selectedAddOn = updateCartDto.selected_add_on.add_on_items;
  //         } else {
  //           const existingItem = existingCart?.cart_items?.find(
  //             (item) =>
  //               item.food_item_id.toString() ===
  //               cartItem.food_item_id.toString(),
  //           );
  //           selectedAddOn = existingItem?.selected_add_on;
  //         }

  //         return {
  //           food_item_id: getObjectId(cartItem.food_item_id),
  //           food_item_price: cartItem.food_item_price,
  //           quantity: Number(cartItem.quantity),
  //           selected_add_on: selectedAddOn,
  //           dish_data: dishItem,
  //         };
  //       },
  //     );

  //     // Calculate totals
  //     let grandTotal = 0;
  //     formattedCartItems.forEach((item) => {
  //       // Base price calculation
  //       const basePrice = Number(item.food_item_price) * item.quantity;

  //       // Add-on price calculation
  //       let addOnTotal = 0;
  //       if (item.selected_add_on && item.selected_add_on.length > 0) {
  //         item.selected_add_on.forEach((addOn) => {
  //           addOnTotal += Number(addOn.addon_price);
  //           console.log(
  //             '🚀 ~ CartService ~ addOnTotal=item.selected_add_on.forEach ~ addOn:',
  //             addOn.addon_price,
  //           );
  //         });
  //       }

  //       console.log('basePrice -- ', basePrice);
  //       console.log('addOnTotal -- ', addOnTotal);

  //       grandTotal += basePrice + addOnTotal;
  //     });

  //     // Prepare final cart items for update
  //     const finalCartItems = formattedCartItems.map((item) => ({
  //       food_item_id: item.food_item_id,
  //       food_item_price: item.food_item_price,
  //       quantity: item.quantity,
  //       selected_add_on: item.selected_add_on,
  //     }));

  //     return await this.cartModel.findOneAndUpdate(
  //       {
  //         restaurant_id: getObjectId(updateCartDto.restaurant_id),
  //         _id: getObjectId(updateCartDto.cart_id),
  //       },
  //       {
  //         $set: {
  //           cart_items: finalCartItems,
  //           sub_total: grandTotal,
  //           grand_total: grandTotal,
  //         },
  //       },
  //       {
  //         new: true,
  //       },
  //     );
  //   } catch (error) {
  //     return error;
  //   }
  // }
  async update(updateCartDto: UpdateCartDto) {
    try {
      // Step 1: Find existing cart
      const existingCart = await this.cartModel.findOne({
        _id: getObjectId(updateCartDto.cart_id),
      });

      if (!existingCart) {
        return 'CART_NOT_FOUND';
      }

      // Step 2: If cart is empty, delete it
      if (updateCartDto.cart_items.length < 1) {
        const cart = await this.cartModel
          .findOneAndDelete({ _id: getObjectId(updateCartDto.cart_id) })
          .exec();
        if (cart) {
          return 'CART_DELETED';
        }
      }

      // Step 3: Get dish item data from DB
      const dishItems = await this.dishItemModel.find({
        _id: {
          $in: updateCartDto.cart_items.map((item) =>
            getObjectId(item.food_item_id),
          ),
        },
      });

      // Step 4: Format each cart item
      const formattedCartItems = updateCartDto.cart_items.map(
        (cartItem: any) => {
          const dishItem = dishItems.find(
            (dish) => dish._id.toString() === cartItem.food_item_id.toString(),
          );

          let selectedAddOn;
          if (cartItem._id) {
            selectedAddOn = cartItem.selected_add_on;
          } else if (
            updateCartDto.selected_add_on &&
            cartItem.food_item_id.toString() ===
              updateCartDto.selected_add_on.food_item_id
          ) {
            selectedAddOn = updateCartDto.selected_add_on.add_on_items;
          } else {
            const existingItem = existingCart?.cart_items?.find(
              (item) =>
                item.food_item_id.toString() ===
                cartItem.food_item_id.toString(),
            );
            selectedAddOn = existingItem?.selected_add_on;
          }

          // ⬇️ NEW CODE STARTS: add support for all extra fields
          return {
            food_item_id: getObjectId(cartItem.food_item_id),
            food_item_name: cartItem.food_item_name,
            food_item_image: cartItem.food_item_image,
            food_item_price: cartItem.food_item_price,
            varient_name: cartItem.varient_name,
            varient_price: cartItem.varient_price || 0,
            add_on_amount: cartItem.add_on_amount || 0,
            quantity: Number(cartItem.quantity),
            selected_add_on: selectedAddOn,
            dish_data: dishItem, // for internal use
          };
          // ⬆️ NEW CODE ENDS
        },
      );

      // Step 5: Calculate total
      let grandTotal = 0;
      formattedCartItems.forEach((item) => {
        const basePrice =
          (Number(item.food_item_price) +
            Number(item.varient_price || 0) +
            Number(item.add_on_amount || 0)) *
          Number(item.quantity);

        let addOnTotal = 0;
        if (item.selected_add_on && item.selected_add_on.length > 0) {
          item.selected_add_on.forEach((addOn) => {
            addOnTotal += Number(addOn.addon_price);
          });
        }

        grandTotal += basePrice + addOnTotal;
      });

      // Step 6: Prepare items to save
      // ⬇️ NEW CODE STARTS: save all fields in DB
      const finalCartItems = formattedCartItems.map((item) => ({
        food_item_id: item.food_item_id,
        food_item_name: item.food_item_name,
        food_item_image: item.food_item_image,
        food_item_price: item.food_item_price,
        varient_name: item.varient_name,
        varient_price: item.varient_price,
        add_on_amount: item.add_on_amount,
        quantity: item.quantity,
        selected_add_on: item.selected_add_on,
      }));
      // ⬆️ NEW CODE ENDS

      // Step 7: Update cart in DB
      const updatedCart = await this.cartModel.findOneAndUpdate(
        {
          restaurant_id: getObjectId(updateCartDto.restaurant_id),
          _id: getObjectId(updateCartDto.cart_id),
        },
        {
          $set: {
            cart_items: finalCartItems,
            sub_total: grandTotal,
            grand_total: grandTotal,
          },
        },
        { new: true },
      );

      // Step 8: Add restaurant details to response
      // ⬇️ NEW CODE STARTS: fetch and attach restaurant data
      const restaurant = await this.restaurantModel
        .findById(updateCartDto.restaurant_id)
        .select(
          '_id vendor_id name about address phone email veg_non_veg minimum_order_value is_online timings gst_percentage restaurant_charge minimum_order_preparation_time',
        )
        .lean();

      // Final response with cart + restaurant
      return {
        ...updatedCart.toObject(),
        restaurant: restaurant || null,
      };
      // ⬆️ NEW CODE ENDS
    } catch (error) {
      return error;
    }
  }

  async remove(cart_id) {
    return await this.cartModel
      .findOneAndDelete({ _id: getObjectId(cart_id) })
      .exec();
  }

  async deleteCartItemById(userId: string, cartId: string, cartItemId: string) {
    const userObjectId = getObjectId(userId);
    const cartObjectId = getObjectId(cartId);
    const cartItemObjectId = getObjectId(cartItemId);

    console.log('🔍 Deleting cart item:', cartItemObjectId.toString());

    const beforeCart = await this.cartModel.findOne({ _id: cartObjectId });
    console.log(
      '📝 Before:',
      beforeCart?.cart_items.map((i) => i._id),
    );

    const result = await this.cartModel.updateOne(
      {
        _id: cartObjectId,
        user_id: userObjectId,
      },
      {
        $pull: {
          cart_items: {
            _id: cartItemObjectId, // ✅ FIXED
          },
        },
      },
    );

    const afterCart = await this.cartModel.findOne({ _id: cartObjectId });
    console.log(
      '✅ After:',
      afterCart?.cart_items?.map((item: any) => item._id),
    );

    if (result.modifiedCount === 0) {
      return { key: 'ITEM_NOT_FOUND_OR_ALREADY_REMOVED' };
    }

    // 🔁 Recalculate totals
    let subTotal = 0;

    afterCart.cart_items.forEach((item: any) => {
      const basePrice =
        (Number(item.food_item_price) +
          (item.varient_price ? Number(item.varient_price) : 0) +
          (item.add_on_amount ? Number(item.add_on_amount) : 0)) *
        Number(item.quantity);

      let addOnTotal = 0;
      if (item.selected_add_on?.length) {
        item.selected_add_on.forEach((addOn: any) => {
          addOnTotal += Number(addOn.addon_price);
        });
      }

      subTotal += basePrice + addOnTotal;
    });

    afterCart.sub_total = subTotal;
    afterCart.grand_total = subTotal;

    await afterCart.save();

    return {
      key: 'ITEM_REMOVED_SUCCESSFULLY',
      cart: afterCart,
    };
  }

  async applyCoupen(body) {
    let session = await this.cartModel.db.startSession();
    try {
      await session.startTransaction();
      let data = await this.cartModel.findOneAndUpdate(
        {
          _id: getObjectId(body.cart_id),
        },
        {
          $set: {
            offer_id: body.offer_id ? getObjectId(body.offer_id) : null,
          },
        },
        {
          new: true,
        },
      );
      await session.commitTransaction();
      await session.endSession();
      return data;
    } catch (err) {
      session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }
}
