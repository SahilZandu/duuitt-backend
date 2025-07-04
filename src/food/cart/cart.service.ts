import { Injectable } from '@nestjs/common';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Cart } from './entities/cart.entity';
import { Model, Types } from 'mongoose';
import { getObjectId } from 'src/common/utilities/500';
import { DishItem } from '../dish-items/entities/dish-item.entity';
import { Restaurant } from '../restaurant/entities/restaurant.entity';
import { Offer } from 'src/offers/schemas/offer.schema';
@Injectable()
export class CartService {
  constructor(
    @InjectModel('Cart') private readonly cartModel: Model<Cart>,
    @InjectModel('DishItem') private readonly dishItemModel: Model<DishItem>,
    @InjectModel('Offer') private readonly offermodal: Model<Offer>,
    @InjectModel('Restaurant')
    private readonly restaurantModel: Model<Restaurant>,
  ) { }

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

    console.log('🟡 Step 1: userObjectId:', userObjectId);
    console.log('🟡 Step 2: cartObjectId:', cartObjectId);
    console.log('🟡 Step 3: cartItemObjectId:', cartItemObjectId);

    // Find the cart first
    const cart = await this.cartModel.findOne({
      _id: cartObjectId,
      user_id: userObjectId
    });

    if (!cart) {
      console.log('❌ Cart not found');
      return { key: 'CART_NOT_FOUND' };
    }

    console.log('📝 Step 4: Cart Before Deletion:', cart.cart_items?.map((i) => i._id));

    // Check if cart item exists
    const initialItemCount = cart.cart_items?.length || 0;
    const cartItemExists = cart.cart_items?.find(item =>
      item._id.toString() === cartItemObjectId.toString()
    );

    if (!cartItemExists) {
      console.log('❌ Cart item not found');
      return { key: 'CART_ITEM_NOT_FOUND' };
    }

    // Filter out the item to be deleted
    cart.cart_items = cart.cart_items.filter(item =>
      item._id.toString() !== cartItemObjectId.toString()
    );

    const finalItemCount = cart.cart_items.length;

    if (initialItemCount === finalItemCount) {
      console.log('❌ No item was removed');
      return { key: 'ITEM_NOT_FOUND_OR_ALREADY_REMOVED' };
    }

    console.log('✅ Step 7: Cart After Deletion:', cart.cart_items.map((item: any) => item._id));

    // Check if cart is now empty
    const cartItemsLength = cart.cart_items?.length ?? 0;
    if (cartItemsLength === 0) {
      console.log('🗑 Step 8: Cart is now empty. Deleting cart...');
      await this.cartModel.deleteOne({ _id: cartObjectId });
      return {
        key: 'CART_DELETED_AS_EMPTY',
        cart: null,
      };
    }

    // Recalculate totals
    let subTotal = 0;

    console.log('🔢 Step 9: Recalculating totals...');
    cart.cart_items.forEach((item: any) => {
      const basePrice = Number(item.food_item_price) || 0;
      const variantPrice = Number(item.varient_price) || 0;
      const addOnAmount = Number(item.add_on_amount) || 0;
      const quantity = Number(item.quantity) || 1;

      const itemTotal = (basePrice + variantPrice + addOnAmount) * quantity;

      let selectedAddOnTotal = 0;
      if (Array.isArray(item.selected_add_on) && item.selected_add_on.length > 0) {
        item.selected_add_on.forEach((addOn: any) => {
          selectedAddOnTotal += (Number(addOn.addon_price) || 0) * quantity;
        });
      }

      subTotal += itemTotal + selectedAddOnTotal;
    });

    cart.sub_total = subTotal;
    cart.grand_total = subTotal;
    // Remove updatedAt since it's not in your Cart model

    console.log('💰 Step 10: New sub_total:', subTotal);

    await cart.save();

    console.log('✅ Step 11: Cart updated and saved successfully.');

    return {
      key: 'ITEM_REMOVED_SUCCESSFULLY',
      cart: cart,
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
  // async applyCoupen(body: { cart_id: string; offer_id?: string }) {
  //   const session = await this.cartModel.db.startSession();
  
  //   try {
  //     await session.startTransaction();
  
  //     const cart = await this.cartModel
  //       .findById(body.cart_id)
  //       .populate('items.dish_id') // For checking category
  //       .lean();
  
  //     if (!cart) throw new Error('Cart not found');
  
  //     if (!body.offer_id) throw new Error('Coupon ID is required');
  
  //     const offer = await this.offerModel.findById(body.offer_id).lean();
  
  //     if (!offer || !offer.status) throw new Error('Invalid or inactive coupon');
  
  //     const usage = offer.usage_conditions || {};
  
  //     // ⛔ Expired
  //     if (offer.expires_at && new Date(offer.expires_at) < new Date()) {
  //       throw new Error('Coupon has expired');
  //     }
  
  //     // ⛔ Usage limit exceeded
  //     if (offer.max_usage_limit > 0 && offer.used_count >= offer.max_usage_limit) {
  //       throw new Error('Coupon usage limit reached');
  //     }
  
  //     // ✅ Min order value
  //     if (usage.min_order_value && cart.total < usage.min_order_value) {
  //       throw new Error(`Minimum order value should be ₹${usage.min_order_value}`);
  //     }
  
  //     // ✅ New user only
  //     if (usage.new_users_only) {
  //       const orderCount = await this.orderModel.countDocuments({ user_id: cart.user_id });
  //       if (orderCount > 0) throw new Error('Coupon valid only for new users');
  //     }
  
  //     // ✅ First order of the day
  //     if (usage.first_order_of_day) {
  //       const startOfDay = new Date();
  //       startOfDay.setHours(0, 0, 0, 0);
  //       const endOfDay = new Date();
  //       endOfDay.setHours(23, 59, 59, 999);
  //       const todayOrders = await this.orderModel.countDocuments({
  //         user_id: cart.user_id,
  //         createdAt: { $gte: startOfDay, $lte: endOfDay },
  //       });
  //       if (todayOrders > 0) throw new Error('Coupon valid only for first order of the day');
  //     }
  
  //     // ✅ Pickup or Delivery only
  //     if (usage.pickup_only && cart.delivery_mode !== 'pickup') {
  //       throw new Error('Coupon only valid for pickup orders');
  //     }
  //     if (usage.delivery_only && cart.delivery_mode !== 'delivery') {
  //       throw new Error('Coupon only valid for delivery orders');
  //     }
  
  //     // ✅ Specific category (at least one item should match)
  //     if (usage.specific_category) {
  //       const matched = cart.items.some((item) => {
  //         return item.dish_id?.category_id?.toString() === usage.specific_category.toString();
  //       });
  //       if (!matched) throw new Error('Coupon requires at least one item from a specific category');
  //     }
  
  //     // ✅ Valid time/date/day
  //     const now = new Date();
  //     const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' }); // e.g. "Monday"
  
  //     if (usage.valid_from && now < new Date(usage.valid_from)) {
  //       throw new Error('Coupon not valid yet');
  //     }
  
  //     if (usage.valid_until && now > new Date(usage.valid_until)) {
  //       throw new Error('Coupon has expired');
  //     }
  
  //     if (Array.isArray(usage.valid_days) && usage.valid_days.length > 0 && !usage.valid_days.includes(currentDay)) {
  //       throw new Error('Coupon not valid today');
  //     }
  
  //     if (usage.time_window_start && usage.time_window_end) {
  //       const currentHourMin = now.getHours() * 60 + now.getMinutes();
  //       const [startHour, startMin] = usage.time_window_start.split(':').map(Number);
  //       const [endHour, endMin] = usage.time_window_end.split(':').map(Number);
  //       const startMinutes = startHour * 60 + startMin;
  //       const endMinutes = endHour * 60 + endMin;
  //       if (currentHourMin < startMinutes || currentHourMin > endMinutes) {
  //         throw new Error(`Coupon is only valid between ${usage.time_window_start} and ${usage.time_window_end}`);
  //       }
  //     }
  
  //     // ✅ Specific users
  //     if (Array.isArray(usage.specific_user_ids) && usage.specific_user_ids.length > 0) {
  //       const isAllowed = usage.specific_user_ids.some((id) => id.toString() === cart.user_id.toString());
  //       if (!isAllowed) throw new Error('Coupon not applicable for this user');
  //     }
  
  //     // ✅ Everything passed - apply coupon
  //     const updatedCart = await this.cartModel.findByIdAndUpdate(
  //       body.cart_id,
  //       {
  //         $set: {
  //           offer_id: offer._id,
  //         },
  //       },
  //       { new: true, session }
  //     );
  
  //     await session.commitTransaction();
  //     session.endSession();
  
  //     return {
  //       statusCode: 200,
  //       message: 'Coupon applied successfully',
  //       data: updatedCart,
  //     };
  //   } catch (err) {
  //     await session.abortTransaction();
  //     session.endSession();
  //     throw new Error(err.message || 'Failed to apply coupon');
  //   }
  // }
  
  

  async findCustomerOffersById(cart_id: string, user_id: string) {
    const cart = await this.cartModel.findOne({
      _id: getObjectId(cart_id),
    });
    console.log('[DEBUG] Cart:', cart);

    if (!cart || !cart.restaurant_id) {
      console.log('[DEBUG] No cart or restaurant ID');
      const allOffers = await this.offermodal.find({ status: true });

      return {
        cart_id,
        restaurant_id: null,
        vendor_id: null,
        vendor_offers: [],
        other_offers: allOffers,
      };
    }

    const restaurant = await this.restaurantModel.findOne({
      _id: getObjectId(cart.restaurant_id),
      is_online: true,
    });
    console.log('[DEBUG] Restaurant:', restaurant);

    if (!restaurant || !restaurant.vendor_id) {
      console.log('[DEBUG] No restaurant or vendor ID');
      const allOffers = await this.offermodal.find({ status: true });

      return {
        cart_id,
        restaurant_id: cart.restaurant_id,
        vendor_id: null,
        vendor_offers: [],
        other_offers: allOffers,
      };
    }

    const vendor_id = restaurant.vendor_id;
    console.log('[DEBUG] Vendor ID:', vendor_id);

    // Step 1: Vendor-specific offers
    const vendorOffers = await this.offermodal.find({
      vendor_id: vendor_id,
      is_vendor_specific: true,
      status: true,
    });

    // Step 2: Other offers (excluding vendor-specific)
    const otherOffers = await this.offermodal.find({
      $or: [
        { restaurant_id: getObjectId(cart.restaurant_id) },
        { vendor_id: { $ne: vendor_id }, is_vendor_specific: false },
        { is_vendor_specific: false, restaurant_id: null, vendor_id: null },
      ],
      status: true,
    });

    return {
      cart_id,
      restaurant_id: cart.restaurant_id,
      vendor_id,
      vendor_offers: vendorOffers,
      other_offers: otherOffers,
    };
  }





}
