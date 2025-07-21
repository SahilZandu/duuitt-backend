import { Injectable } from '@nestjs/common';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Cart } from './entities/cart.entity';
import mongoose, { Model, Types } from 'mongoose';
import { getObjectId } from 'src/common/utilities/500';
import { DishItem } from '../dish-items/entities/dish-item.entity';
import { Restaurant } from '../restaurant/entities/restaurant.entity';
import { Offer, UsageConditions } from 'src/offers/schemas/offer.schema';
import { Order } from 'src/order/schema/order.schema';
import { FoodOrder } from '../food-order/entities/food-order.entity';
@Injectable()
export class CartService {
  constructor(
    @InjectModel('Cart') private readonly cartModel: Model<Cart>,
    @InjectModel('DishItem') private readonly dishItemModel: Model<DishItem>,
    @InjectModel('Offer') private readonly offermodal: Model<Offer>,
    @InjectModel('FoodOrder') private readonly FoodOrdermodal: Model<FoodOrder>,
    @InjectModel('FoodOrder') private readonly foodOrderModel: Model<FoodOrder>,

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
    createCartDto.offer_id =
      createCartDto.offer_id && createCartDto.offer_id !== ''
        ? getObjectId(createCartDto.offer_id)
        : null;

    // Check if cart already exists for the user and restauran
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
        (Number(item.varient_price) > 0
          ? Number(item.varient_price)
          : Number(item.food_item_price)) * Number(item.quantity);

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

    // // Set totals
    // createCartDto.sub_total = itemTotal;
    // createCartDto.grand_total = itemTotal;

    // // Save cart
    // const newCart = new this.cartModel({ ...createCartDto });
    // const savedCart = await newCart.save();

    // Fetch restaurant info
    const restaurant = await this.restaurantModel
      .findById(createCartDto.restaurant_id)
      .select(
        '_id vendor_id name about address phone email veg_non_veg minimum_order_value is_online timings gst_percentage restaurant_charge minimum_order_preparation_time location',
      )
      .lean();
    // 🔽 Calculate charges
    const gstPercentage = Number(restaurant?.gst_percentage || 0);
    const restaurantChargePercentage = Number(
      restaurant?.restaurant_charge || 0,
    );
    const platformFee = Number(process.env.FOOD_ORDER_PLATFORM_FEE || 5);

    // ✅ Handle delivery fee and distance_km (default to 0 if not available)
    const delivery_fee = Number(0);
    const distance_km = Number(0);

    const tax_amount = (itemTotal * gstPercentage) / 100;
    const restaurant_charge_amount =
      (itemTotal * restaurantChargePercentage) / 100;

    const grandTotal =
      itemTotal +
      tax_amount +
      restaurant_charge_amount +
      platformFee +
      delivery_fee;

    // 🔽 Save totals in DTO
    createCartDto.sub_total = itemTotal;
    createCartDto.gst_percentage = gstPercentage;
    createCartDto.tax_amount = tax_amount;
    createCartDto.restaurantChargePercentage = restaurantChargePercentage;
    createCartDto.restaurant_charge_amount = restaurant_charge_amount;
    createCartDto.platform_fee = platformFee;
    createCartDto.delivery_fee = delivery_fee;
    createCartDto.distance_km = distance_km;
    createCartDto.grand_total = grandTotal;

    // 🔽 Save cart
    const newCart = new this.cartModel({ ...createCartDto });
    const savedCart = await newCart.save();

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

  // async findOne(user_id) {
  //   const data = await this.cartModel.aggregate([
  //     {
  //       $match: {
  //         user_id: getObjectId(user_id),
  //       },
  //     },
  //     {
  //       $lookup: {
  //         from: 'dish-item',
  //         localField: 'cart_items.food_item_id',
  //         foreignField: '_id',
  //         as: 'food_item',
  //       },
  //     },
  //     {
  //       $lookup: {
  //         from: 'restaurants',
  //         localField: 'restaurant_id',
  //         foreignField: '_id',
  //         as: 'restaurant',
  //       },
  //     },
  //     {
  //       $unwind: {
  //         path: '$restaurant',
  //         preserveNullAndEmptyArrays: true, // Includes documents where 'tags' is null or empty
  //       },
  //     },
  //     {
  //       $lookup: {
  //         from: 'offers',
  //         localField: 'offer_id',
  //         foreignField: '_id',
  //         as: 'offer',
  //       },
  //     },
  //     {
  //       $unwind: {
  //         path: '$offer',
  //         preserveNullAndEmptyArrays: true, // Includes documents where 'tags' is null or empty
  //       },
  //     },
  //   ]);
  //   if (data && data[0]) {
  //     const food = data[0].food_item;
  //     data[0].food_item = [];
  //     for (let i = 0; i < data[0].cart_items.length; i++) {
  //       for (let j = 0; j < food.length; j++) {
  //         if (
  //           data[0].cart_items[i].food_item_id.toString() ==
  //           food[j]._id.toString()
  //         ) {
  //           food[j].quantity = data[0].cart_items[i].quantity;
  //           data[0].food_item.push(food[j]);
  //           break;
  //         }
  //       }
  //     }
  //   }
  //   const modifiedSelectedAddOn = data?.[0]?.cart_items?.map((item) => {
  //     return {
  //       food_item_id: item.food_item_id,
  //       selected_add_on: item.selected_add_on,
  //     };
  //   });
  //   // deleting selected_add_on from cart_items
  //   data?.[0]?.cart_items?.forEach((item) => {
  //     delete item.selected_add_on;
  //   });
  //   const modifiedDFoodItem = data?.[0]?.food_item?.map((item) => {
  //     modifiedSelectedAddOn?.forEach((addOn) => {
  //       if (item._id.toString() === addOn.food_item_id.toString()) {
  //         item.selected_add_on = addOn.selected_add_on;
  //       }
  //     });
  //     return {
  //       ...item,
  //       selling_price: data[0]?.cart_items?.find(
  //         (cartItem) =>
  //           cartItem.food_item_id.toString() === item._id.toString(),
  //       ).food_item_price,
  //     };
  //   });
  //   const modifiedData = {
  //     ...data?.[0],
  //     food_item: modifiedDFoodItem,
  //   };
  //   return data ? modifiedData : null;
  // }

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
          preserveNullAndEmptyArrays: true,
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
          preserveNullAndEmptyArrays: true,
        },
      },
    ]);

    if (data && data[0]) {
      const food = data[0].food_item;
      data[0].food_item = [];

      for (let i = 0; i < data[0].cart_items.length; i++) {
        for (let j = 0; j < food.length; j++) {
          if (
            data[0].cart_items[i].food_item_id.toString() ===
            food[j]._id.toString()
          ) {
            food[j].quantity = data[0].cart_items[i].quantity;
            food[j].selected_add_on = data[0].cart_items[i].selected_add_on; // <-- keep selected_add_on
            data[0].food_item.push(food[j]);
            break;
          }
        }
      }
    }

    // <<==== NEW CODE BLOCK START ====>>
    const modifiedSelectedAddOn = data?.[0]?.cart_items?.map((item) => {
      return {
        food_item_id: item.food_item_id,
        selected_add_on: item.selected_add_on,
      };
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
        )?.food_item_price,
      };
    });

    const modifiedData = {
      ...data?.[0],
      food_item: modifiedDFoodItem,
    };

    // Add delivery_fee and distance from cart level
    modifiedData.delivery_fee = data[0]?.delivery_fee || 0;
    modifiedData.distance_km = data[0]?.distance_km || 0;
    // <<==== NEW CODE BLOCK END ====>>

    return data ? modifiedData : null;
  }

  // async update(updateCartDto: UpdateCartDto) {
  //   try {
  //     // Step 1: Find existing cart
  //     const existingCart = await this.cartModel.findOne({
  //       _id: getObjectId(updateCartDto.cart_id),
  //     });

  //     if (!existingCart) return 'CART_NOT_FOUND';

  //     // Step 2: If cart is empty, delete it
  //     if (updateCartDto.cart_items.length < 1) {
  //       const cart = await this.cartModel
  //         .findOneAndDelete({ _id: getObjectId(updateCartDto.cart_id) })
  //         .exec();
  //       return cart ? 'CART_DELETED' : 'CART_NOT_FOUND';
  //     }

  //     // Step 3: Get dish item data from DB
  //     const dishItems = await this.dishItemModel.find({
  //       _id: {
  //         $in: updateCartDto.cart_items.map((item) =>
  //           getObjectId(item.food_item_id),
  //         ),
  //       },
  //     });

  //     // Step 4: Format each cart item (with addon quantity logic)
  //     const formattedCartItems = updateCartDto.cart_items.map(
  //       (cartItem: any) => {
  //         const dishItem = dishItems.find(
  //           (dish) => dish._id.toString() === cartItem.food_item_id.toString(),
  //         );

  //         const quantity = Number(cartItem.quantity);

  //         const selectedAddOnsArray = Array.isArray(cartItem.selected_add_on)
  //           ? cartItem.selected_add_on.map((addon: any) => {
  //               const addonPrice = Number(addon.addon_price) || 0;
  //               return {
  //                 addon_prod_id: getObjectId(addon.addon_prod_id),
  //                 addon_group_id: getObjectId(addon.addon_group_id),
  //                 addon_name: addon.addon_name,
  //                 addon_price: addonPrice,
  //                 addon_quantity: quantity,
  //                 addon_total_price: addonPrice * quantity,
  //               };
  //             })
  //           : [];

  //         const addOnAmount = selectedAddOnsArray.reduce((sum, addon) => {
  //           return sum + addon.addon_total_price;
  //         }, 0);

  //         return {
  //           food_item_id: getObjectId(cartItem.food_item_id),
  //           food_item_name: cartItem.food_item_name,
  //           food_item_image: cartItem.food_item_image,
  //           food_item_price: cartItem.food_item_price,
  //           varient_name: cartItem.varient_name,
  //           varient_price: cartItem.varient_price || 0,
  //           add_on_amount: addOnAmount,
  //           quantity: quantity,
  //           selected_add_on: selectedAddOnsArray,
  //           dish_data: dishItem,
  //         };
  //       },
  //     );

  //     // Step 5: Calculate grand total
  //     let grandTotal = 0;
  //     formattedCartItems.forEach((item) => {
  //       const basePrice =
  //         Number(item.varient_price) > 0
  //           ? Number(item.varient_price) * Number(item.quantity)
  //           : Number(item.food_item_price) * Number(item.quantity);

  //       const addOnTotal = item.selected_add_on.reduce(
  //         (sum, addon) => sum + Number(addon.addon_total_price || 0),
  //         0,
  //       );

  //       grandTotal += basePrice + addOnTotal;
  //     });

  //     // Step 6: Prepare items to save
  //     const finalCartItems = formattedCartItems.map((item) => ({
  //       food_item_id: item.food_item_id,
  //       food_item_name: item.food_item_name,
  //       food_item_image: item.food_item_image,
  //       food_item_price: item.food_item_price,
  //       varient_name: item.varient_name,
  //       varient_price: item.varient_price,
  //       add_on_amount: item.add_on_amount,
  //       quantity: item.quantity,
  //       selected_add_on: item.selected_add_on,
  //     }));

  //     // Step 7: Update cart in DB
  //     const updatedCart = await this.cartModel.findOneAndUpdate(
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
  //       { new: true },
  //     );

  //     // Step 8: Add restaurant details to response
  //     const restaurant = await this.restaurantModel
  //       .findById(updateCartDto.restaurant_id)
  //       .select(
  //         '_id vendor_id name about address phone email veg_non_veg minimum_order_value is_online timings gst_percentage restaurant_charge minimum_order_preparation_time',
  //       )
  //       .lean();

  //     return {
  //       ...updatedCart.toObject(),
  //       restaurant: restaurant || null,
  //     };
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

      if (!existingCart) return 'CART_NOT_FOUND';

      // Step 2: If cart is empty, delete it
      if (updateCartDto.cart_items.length < 1) {
        const cart = await this.cartModel
          .findOneAndDelete({ _id: getObjectId(updateCartDto.cart_id) })
          .exec();
        return cart ? 'CART_DELETED' : 'CART_NOT_FOUND';
      }

      // Step 3: Get dish item data from DB
      const dishItems = await this.dishItemModel.find({
        _id: {
          $in: updateCartDto.cart_items.map((item) =>
            getObjectId(item.food_item_id),
          ),
        },
      });

      // Step 4: Format each cart item (with addon quantity logic)
      const formattedCartItems = updateCartDto.cart_items.map(
        (cartItem: any) => {
          const dishItem = dishItems.find(
            (dish) => dish._id.toString() === cartItem.food_item_id.toString(),
          );

          const quantity = Number(cartItem.quantity);

          const selectedAddOnsArray = Array.isArray(cartItem.selected_add_on)
            ? cartItem.selected_add_on.map((addon: any) => {
                const addonPrice = Number(addon.addon_price) || 0;
                return {
                  addon_prod_id: getObjectId(addon.addon_prod_id),
                  addon_group_id: getObjectId(addon.addon_group_id),
                  addon_name: addon.addon_name,
                  addon_price: addonPrice,
                  addon_quantity: quantity,
                  addon_total_price: addonPrice * quantity,
                };
              })
            : [];

          const addOnAmount = selectedAddOnsArray.reduce((sum, addon) => {
            return sum + addon.addon_total_price;
          }, 0);

          return {
            food_item_id: getObjectId(cartItem.food_item_id),
            food_item_name: cartItem.food_item_name,
            food_item_image: cartItem.food_item_image,
            food_item_price: cartItem.food_item_price,
            varient_name: cartItem.varient_name,
            varient_price: cartItem.varient_price || 0,
            add_on_amount: addOnAmount,
            quantity: quantity,
            selected_add_on: selectedAddOnsArray,
            dish_data: dishItem,
          };
        },
      );

      // Step 5: Calculate item total
      let itemTotal = 0;
      formattedCartItems.forEach((item) => {
        const basePrice =
          Number(item.varient_price) > 0
            ? Number(item.varient_price) * Number(item.quantity)
            : Number(item.food_item_price) * Number(item.quantity);

        const addOnTotal = item.selected_add_on.reduce(
          (sum, addon) => sum + Number(addon.addon_total_price || 0),
          0,
        );

        itemTotal += basePrice + addOnTotal;
      });

      // Step 6: Fetch restaurant details for calculation
      const restaurant = await this.restaurantModel
        .findById(updateCartDto.restaurant_id)
        .select(
          '_id vendor_id name about address phone email veg_non_veg minimum_order_value is_online timings gst_percentage restaurant_charge minimum_order_preparation_time',
        )
        .lean();

      // Step 7: Calculate Charges
      // ⬇️⬇️ New Code START: Calculations for taxes, fees, delivery, etc.
      const gstPercentage = Number(restaurant?.gst_percentage || 0);
      const restaurantChargePercentage = Number(
        restaurant?.restaurant_charge || 0,
      );
      const platformFee = Number(process.env.FOOD_ORDER_PLATFORM_FEE || 5);
      const deliveryFee = existingCart?.delivery_fee || 0;
      const distanceKm = existingCart?.distance_km || 0;

      const tax_amount = (itemTotal * gstPercentage) / 100;
      const restaurant_charge_amount =
        (itemTotal * restaurantChargePercentage) / 100;

      const grandTotal =
        itemTotal +
        tax_amount +
        restaurant_charge_amount +
        platformFee +
        deliveryFee;
      // ⬆️⬆️ New Code END

      // Step 8: Prepare items to save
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

      // Step 9: Update cart in DB
      const updatedCart = await this.cartModel.findOneAndUpdate(
        {
          restaurant_id: getObjectId(updateCartDto.restaurant_id),
          _id: getObjectId(updateCartDto.cart_id),
        },
        {
          $set: {
            cart_items: finalCartItems,
            sub_total: itemTotal,
            tax_amount,
            gst_percentage: gstPercentage,
            restaurantChargePercentage,
            restaurant_charge_amount,
            platform_fee: platformFee,
            delivery_fee: deliveryFee,
            distance_km: distanceKm,
            grand_total: grandTotal,
            total_pay: grandTotal,
            is_offer_applied: false,
            discount_amount: 0,
          },
          $unset: {
            offer_id: '',
            offer_details: '',
          },
        },
        { new: true },
      );

      return {
        ...updatedCart.toObject(),
        restaurant: restaurant || null,
      };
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
      user_id: userObjectId,
    });

    if (!cart) {
      console.log('❌ Cart not found');
      return { key: 'CART_NOT_FOUND' };
    }

    console.log(
      '📝 Step 4: Cart Before Deletion:',
      cart.cart_items?.map((i) => i._id),
    );

    // Check if cart item exists
    const initialItemCount = cart.cart_items?.length || 0;
    const cartItemExists = cart.cart_items?.find(
      (item) => item._id.toString() === cartItemObjectId.toString(),
    );

    if (!cartItemExists) {
      console.log('❌ Cart item not found');
      return { key: 'CART_ITEM_NOT_FOUND' };
    }

    // Filter out the item to be deleted
    cart.cart_items = cart.cart_items.filter(
      (item) => item._id.toString() !== cartItemObjectId.toString(),
    );

    const finalItemCount = cart.cart_items.length;

    if (initialItemCount === finalItemCount) {
      console.log('❌ No item was removed');
      return { key: 'ITEM_NOT_FOUND_OR_ALREADY_REMOVED' };
    }

    console.log(
      '✅ Step 7: Cart After Deletion:',
      cart.cart_items.map((item: any) => item._id),
    );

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
      if (
        Array.isArray(item.selected_add_on) &&
        item.selected_add_on.length > 0
      ) {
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

  // async applyCoupen(body: { cart_id: string; offer_id?: string }) {
  //   const session = await this.cartModel.db.startSession();

  //   try {
  //     await session.startTransaction();
  //     console.log('➡️ Starting coupon application...');

  //     // Validate cart ID
  //     let cartId;
  //     try {
  //       cartId = new mongoose.Types.ObjectId(body.cart_id);
  //     } catch (err) {
  //       throw new Error('Invalid cart ID');
  //     }

  //     // Fetch cart
  //     let cart = await this.cartModel.findOne({ _id: cartId }).lean();
  //     if (!cart) throw new Error('Cart not found');

  //     if (!body.offer_id) throw new Error('Coupon ID is required');

  //     // Fetch offer
  //     const offer = await this.offermodal.findById(body.offer_id).lean();
  //     if (!offer || !offer.status)
  //       throw new Error('Invalid or inactive coupon');

  //     const usage = (offer.usage_conditions || {}) as UsageConditions;

  //     // Usage limit
  //     if (
  //       offer.max_usage_limit > 0 &&
  //       offer.used_count >= offer.max_usage_limit
  //     ) {
  //       throw new Error('Coupon usage limit reached');
  //     }

  //     // Reset previous coupon if applied
  //     if (cart.is_offer_applied) {
  //       await this.cartModel.updateOne(
  //         { _id: cartId },
  //         {
  //           $unset: {
  //             offer_id: '',
  //             offer_details: '',
  //             is_offer_applied: '',
  //           },
  //           $set: {
  //             grand_total: cart.sub_total,
  //             total_pay: cart.sub_total,
  //           },
  //         },
  //         { session },
  //       );

  //       // Re-fetch cart after reset
  //       cart = await this.cartModel.findOne({ _id: cartId }).lean();
  //     }

  //     // Check min order value
  //     if (usage.min_order_value && cart.sub_total < usage.min_order_value) {
  //       throw new Error(
  //         `Minimum order value should be ₹${usage.min_order_value}`,
  //       );
  //     }

  //     // First order of day
  //     if (usage.first_order_of_day) {
  //       const startOfDay = new Date();
  //       startOfDay.setHours(0, 0, 0, 0);
  //       const endOfDay = new Date();
  //       endOfDay.setHours(23, 59, 59, 999);

  //       const todayOrders = await this.FoodOrdermodal.countDocuments({
  //         user_id: cart.user_id,
  //         createdAt: { $gte: startOfDay, $lte: endOfDay },
  //       });

  //       if (todayOrders > 0)
  //         throw new Error('Coupon valid only for first order of the day');
  //     }

  //     // Validity check
  //     const now = new Date();
  //     if (usage.valid_from && now < new Date(usage.valid_from)) {
  //       throw new Error('Coupon not valid yet');
  //     }
  //     if (usage.valid_until && now > new Date(usage.valid_until)) {
  //       throw new Error('Coupon has expired');
  //     }

  //     // Specific user access
  //     if (
  //       Array.isArray(usage.specific_user_ids) &&
  //       usage.specific_user_ids.length > 0
  //     ) {
  //       const isAllowed = usage.specific_user_ids.some(
  //         (id) => id.toString() === cart.user_id.toString(),
  //       );
  //       if (!isAllowed) throw new Error('Coupon not applicable for this user');
  //     }

  //     // Prepare offer_details
  //     const offerDetails = {
  //       offer_id: offer._id,
  //       coupon_name: offer.title,
  //       type: offer.type,
  //       start_date: usage.valid_from ? new Date(usage.valid_from) : null,
  //       end_date: usage.valid_until ? new Date(usage.valid_until) : null,
  //       coupon_added_date: new Date(),
  //       coupon_type: offer.discount_type,
  //       discount_value: offer.discount_price || 0,
  //     };

  //     // Recalculate grand_total
  //     let newGrandTotal = cart.sub_total;

  //     if (offerDetails.coupon_type === 'percentage') {
  //       const discountAmt =
  //         (cart.sub_total * offerDetails.discount_value) / 100;
  //       newGrandTotal = cart.sub_total - discountAmt;
  //     } else if (offerDetails.coupon_type === 'price') {
  //       newGrandTotal = cart.sub_total - offerDetails.discount_value;
  //     }

  //     if (newGrandTotal < 0) newGrandTotal = 0;

  //     // Update cart
  //     const updatedCart = await this.cartModel.findOneAndUpdate(
  //       { _id: cartId },
  //       {
  //         $set: {
  //           offer_id: offer._id,
  //           is_offer_applied: true,
  //           offer_details: offerDetails,
  //           grand_total: newGrandTotal,
  //           total_pay: newGrandTotal,
  //         },
  //       },
  //       { new: true, session },
  //     );

  //     await session.commitTransaction();
  //     session.endSession();

  //     return {
  //       statusCode: 200,
  //       message: 'Coupon applied successfully',
  //       data: updatedCart,
  //     };
  //   } catch (err) {
  //     console.error('❌ Error applying coupon:', err);
  //     await session.abortTransaction();
  //     session.endSession();
  //     throw new Error(err.message || 'Failed to apply coupon');
  //   }
  // }

  async applyCoupen(body: { cart_id: string; offer_id?: string }) {
    const session = await this.cartModel.db.startSession();

    try {
      await session.startTransaction();

      // Validate cart ID
      let cartId;
      try {
        cartId = new mongoose.Types.ObjectId(body.cart_id);
      } catch (err) {
        return {
          statusCode: 400,
          message: 'Invalid cart ID',
          data: null,
        };
      }

      // Fetch cart
      let cart = await this.cartModel.findOne({ _id: cartId }).lean();
      if (!cart) {
        return {
          statusCode: 404,
          message: 'Cart not found',
          data: null,
        };
      }

      if (!body.offer_id) {
        return {
          statusCode: 400,
          message: 'Coupon ID is required',
          data: null,
        };
      }

      const offer = await this.offermodal.findById(body.offer_id).lean();
      if (!offer || !offer.status) {
        return {
          statusCode: 400,
          message: 'Invalid or inactive coupon',
          data: null,
        };
      }

      const usage = (offer.usage_conditions || {}) as UsageConditions;

      if (
        offer.max_usage_limit > 0 &&
        offer.used_count >= offer.max_usage_limit
      ) {
        return {
          statusCode: 400,
          message: 'Coupon usage limit reached',
          data: null,
        };
      }

      // Reset if offer applied
      if (cart.is_offer_applied) {
        await this.cartModel.updateOne(
          { _id: cartId },
          {
            $unset: {
              offer_id: '',
              offer_details: '',
              is_offer_applied: '',
            },
            $set: {
              grand_total: cart.sub_total,
              total_pay: cart.sub_total,
            },
          },
          { session },
        );

        cart = await this.cartModel.findOne({ _id: cartId }).lean();
      }

      if (usage.min_order_value && cart.sub_total < usage.min_order_value) {
        return {
          statusCode: 400,
          message: `Minimum order value should be ₹${usage.min_order_value}`,
          data: null,
        };
      }

      if (usage.first_order_of_day) {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        const todayOrders = await this.FoodOrdermodal.countDocuments({
          user_id: cart.user_id,
          createdAt: { $gte: startOfDay, $lte: endOfDay },
        });

        if (todayOrders > 0) {
          return {
            statusCode: 400,
            message: 'Coupon valid only for first order of the day',
            data: null,
          };
        }
      }

      const now = new Date();
      if (usage.valid_from && now < new Date(usage.valid_from)) {
        return {
          statusCode: 400,
          message: 'Coupon not valid yet',
          data: null,
        };
      }

      if (usage.valid_until && now > new Date(usage.valid_until)) {
        return {
          statusCode: 400,
          message: 'Coupon has expired',
          data: null,
        };
      }

      if (
        Array.isArray(usage.specific_user_ids) &&
        usage.specific_user_ids.length > 0
      ) {
        const isAllowed = usage.specific_user_ids.some(
          (id) => id.toString() === cart.user_id.toString(),
        );
        if (!isAllowed) {
          return {
            statusCode: 403,
            message: 'Coupon not applicable for this user',
            data: null,
          };
        }
      }

      // Prepare offer_details
      const offerDetails = {
        offer_id: offer._id,
        coupon_name: offer.title,
        type: offer.type,
        start_date: usage.valid_from ? new Date(usage.valid_from) : null,
        end_date: usage.valid_until ? new Date(usage.valid_until) : null,
        coupon_added_date: new Date(),
        coupon_type: offer.discount_type,
        discount_value: offer.discount_price || 0,
      };

      const sub_total = cart.sub_total || 0;
      const delivery_fee = cart.delivery_fee || 0;
      const distance_km = cart.distance_km || 0;
      const gst_percentage = cart.gst_percentage || 0;
      const restaurantChargePercentage = cart.restaurantChargePercentage || 0;
      const platform_fee = cart.platform_fee || 0;

      // Apply discount
      let discount_amount = 0;
      if (offerDetails.coupon_type === 'percentage') {
        discount_amount = (sub_total * offerDetails.discount_value) / 100;
      } else if (offerDetails.coupon_type === 'price') {
        discount_amount = offerDetails.discount_value;
      }
      if (discount_amount > sub_total) discount_amount = sub_total;

      const discounted_sub_total = sub_total - discount_amount;

      const restaurant_charge_amount =
        (discounted_sub_total * restaurantChargePercentage) / 100;

      const tax_amount =
        ((discounted_sub_total + restaurant_charge_amount) * gst_percentage) /
        100;

      const grand_total =
        discounted_sub_total +
        restaurant_charge_amount +
        tax_amount +
        delivery_fee +
        platform_fee;

      const updatedCart = await this.cartModel.findOneAndUpdate(
        { _id: cartId },
        {
          $set: {
            offer_id: offer._id,
            is_offer_applied: true,
            offer_details: offerDetails,
            grand_total: grand_total,
            total_pay: grand_total,
            discount_amount: discount_amount,
            restaurant_charge_amount: restaurant_charge_amount,
            tax_amount: tax_amount,
            delivery_fee: delivery_fee,
            distance_km: distance_km,
          },
        },
        { new: true, session },
      );

      await session.commitTransaction();
      session.endSession();

      return {
        statusCode: 200,
        message: 'Coupon applied successfully',
        data: updatedCart,
      };
    } catch (err) {
      console.error('❌ Error applying coupon:', err);
      await session.abortTransaction();
      session.endSession();

      return {
        statusCode: 500,
        message: err.message || 'Failed to apply coupon',
        data: null,
      };
    }
  }

  // async removeCoupon(body: { cart_id: string }) {
  //   const session = await this.cartModel.db.startSession();

  //   try {
  //     await session.startTransaction();
  //     console.log('🧹 Starting coupon removal...');

  //     // Validate cart ID
  //     let cartId;
  //     try {
  //       cartId = new mongoose.Types.ObjectId(body.cart_id);
  //     } catch (err) {
  //       console.error('❌ Invalid ObjectId format:', body.cart_id);
  //       throw new Error('Invalid cart ID');
  //     }

  //     // Fetch cart
  //     const cart = await this.cartModel.findOne({ _id: cartId }).lean();
  //     if (!cart) {
  //       console.error('❌ Cart not found with ID:', cartId);
  //       throw new Error('Cart not found');
  //     }

  //     if (!cart.is_offer_applied) {
  //       throw new Error('No coupon applied to this cart');
  //     }

  //     // Recalculate grand_total and total_pay after removing offer
  //     let originalTotal = cart.grand_total;

  //     // If offer_details is available, try to reverse it
  //     if (cart.offer_details) {
  //       const { coupon_type, discount_value } = cart.offer_details;

  //       if (coupon_type === 'percentage') {
  //         const discountedAmt =
  //           (originalTotal * discount_value) / (100 - discount_value);
  //         originalTotal = originalTotal + discountedAmt;
  //       } else if (coupon_type === 'price') {
  //         originalTotal = originalTotal + discount_value;
  //       }
  //     }

  //     // Update cart
  //     const updatedCart = await this.cartModel.findOneAndUpdate(
  //       { _id: cartId },
  //       {
  //         $unset: {
  //           offer_id: '',
  //           offer_details: '',
  //         },
  //         $set: {
  //           is_offer_applied: false,
  //           grand_total: originalTotal,
  //           total_pay: originalTotal,
  //         },
  //       },
  //       { new: true, session },
  //     );

  //     if (!updatedCart) {
  //       console.error(
  //         '❌ Failed to update cart while removing coupon:',
  //         cartId,
  //       );
  //       throw new Error('Failed to remove coupon from cart');
  //     }

  //     console.log('✅ Coupon removed from cart:', updatedCart._id);

  //     await session.commitTransaction();
  //     session.endSession();

  //     return {
  //       statusCode: 200,
  //       message: 'Coupon removed successfully',
  //       data: updatedCart,
  //     };
  //   } catch (err) {
  //     console.error('❌ Error removing coupon:', err);
  //     await session.abortTransaction();
  //     session.endSession();
  //     throw new Error(err.message || 'Failed to remove coupon');
  //   }
  // }

  async removeCoupon(body: { cart_id: string }) {
    const session = await this.cartModel.db.startSession();

    try {
      await session.startTransaction();
      console.log('🧹 Starting coupon removal...');

      // Validate cart ID
      let cartId;
      try {
        cartId = new mongoose.Types.ObjectId(body.cart_id);
      } catch (err) {
        console.error('❌ Invalid ObjectId format:', body.cart_id);
        return {
          statusCode: 400,
          message: 'Invalid cart ID',
          data: null,
        };
      }

      // Fetch cart
      const cart = await this.cartModel.findOne({ _id: cartId }).lean();
      if (!cart) {
        console.error('❌ Cart not found with ID:', cartId);
        return {
          statusCode: 404,
          message: 'Cart not found',
          data: null,
        };
      }

      if (!cart.is_offer_applied) {
        return {
          statusCode: 400,
          message: 'No coupon applied to this cart',
          data: null,
        };
      }

      // ⬇️ New Calculation Block
      let sub_total = cart.sub_total || 0;
      let distance_km = cart.distance_km || 0;
      let delivery_fee = cart.delivery_fee || 0;

      const gst_percentage = cart.gst_percentage || 0;
      const restaurantChargePercentage = cart.restaurantChargePercentage || 0;
      const platform_fee = cart.platform_fee || 0;

      let tax_amount = Number(((sub_total * gst_percentage) / 100).toFixed(2));
      let restaurant_charge_amount = Number(
        ((sub_total * restaurantChargePercentage) / 100).toFixed(2),
      );

      let discount_amount = 0;

      const grand_total = Number(
        (
          sub_total +
          tax_amount +
          restaurant_charge_amount +
          platform_fee +
          delivery_fee
        ).toFixed(2),
      );
      // ⬆️ Calculation Block Ends

      // Update cart
      const updatedCart = await this.cartModel.findOneAndUpdate(
        { _id: cartId },
        {
          $unset: {
            offer_id: '',
            offer_details: '',
          },
          $set: {
            is_offer_applied: false,
            sub_total,
            distance_km,
            delivery_fee,
            gst_percentage,
            tax_amount,
            discount_amount,
            restaurantChargePercentage,
            restaurant_charge_amount,
            platform_fee,
            grand_total,
            total_pay: grand_total,
          },
        },
        { new: true, session },
      );

      if (!updatedCart) {
        console.error(
          '❌ Failed to update cart while removing coupon:',
          cartId,
        );
        return {
          statusCode: 500,
          message: 'Failed to remove coupon from cart',
          data: null,
        };
      }

      console.log('✅ Coupon removed from cart:', updatedCart._id);

      await session.commitTransaction();
      session.endSession();

      return {
        statusCode: 200,
        message: 'Coupon removed successfully',
        data: updatedCart,
      };
    } catch (err) {
      console.error('❌ Error removing coupon:', err);
      await session.abortTransaction();
      session.endSession();
      return {
        statusCode: 500,
        message: err.message || 'Failed to remove coupon',
        data: null,
      };
    }
  }

  async findCustomerOffers(user_id: string) {
    const now = new Date();

    const validOffers = await this.offermodal.find({
      status: true,
      $and: [
        {
          $or: [
            { 'usage_conditions.valid_from': { $exists: false } },
            { 'usage_conditions.valid_from': { $lte: now } },
          ],
        },
        {
          $or: [
            { 'usage_conditions.valid_until': { $exists: false } },
            { 'usage_conditions.valid_until': { $gte: now } },
          ],
        },
      ],
    });

    return {
      user_id,
      offers: validOffers,
    };
  }

  async reorderFromOrder(order_id: string, user_id: string) {
    //  console.log('dfdfd', order_id, user_id);
    const order = await this.foodOrderModel
      .findOne({
        _id: getObjectId(order_id),
        customer_id: getObjectId(user_id),
      })
      .lean();

    if (!order) {
      return { key: 'ORDER_NOT_FOUND' };
    }

    // Prepare cart DTO from order — totals will be calculated inside create()
    const createCartDto = {
      user_id,
      restaurant_id: order.restaurant_id,
      offer_id: null, // you can use order.offer_id if you want to apply previous offer
      cart_items: order.cart_items.map((item: any) => ({
        food_item_id: item.food_item_id,
        food_item_name: item.food_item_name || null,
        food_item_image: item.food_item_image || null,
        food_item_price: item.food_item_price,
        varient_name: item.varient_name || null,
        varient_price: item.varient_price,
        quantity: item.quantity,
        add_on_amount: item.add_on_amount || 0,
        selected_add_on: item.selected_add_on || [],
      })),
    };

    // ✅ Totals (sub_total, grand_total, total_pay) will be recalculated here
    return await this.create(createCartDto as any, user_id);
  }

  async calculateDeliveryFee(body: any) {
    const { cart_id, customer_location, rest_location } = body;

    // Step 1: Fetch the cart
    const cart = await this.cartModel.findById(cart_id);
    if (!cart) throw new Error('CART_NOT_FOUND');

    // Step 2: Calculate distance using Haversine formula
    function haversineDistance(coord1: any, coord2: any): number {
      const toRad = (value: number) => (value * Math.PI) / 180;
      const R = 6371; // Earth radius in KM

      const dLat = toRad(coord2.lat - coord1.lat);
      const dLng = toRad(coord2.lng - coord1.lng);

      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(coord1.lat)) *
          Math.cos(toRad(coord2.lat)) *
          Math.sin(dLng / 2) ** 2;

      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    }

    const distance = haversineDistance(customer_location, rest_location);

    // Step 3: Define delivery rate slabs
    function calculateRate(
      distance: number,
      slabs: { max: number; rate: number }[],
    ) {
      for (const slab of slabs) {
        if (distance <= slab.max) return slab.rate;
      }
      return slabs[slabs.length - 1].rate;
    }

    const rate = calculateRate(distance, [
      { max: 4, rate: 2 },
      { max: 6, rate: 2 },
      { max: 100, rate: 4 },
    ]);

    const deliveryFee = rate * distance;

    // Step 4: Fetch restaurant for fee calculations
    const restaurant = await this.restaurantModel
      .findById(cart.restaurant_id)
      .select(
        '_id vendor_id name about address phone email veg_non_veg minimum_order_value is_online timings gst_percentage restaurant_charge minimum_order_preparation_time location',
      )
      .lean();

    const platformFee = cart.platform_fee || 0;
    const itemTotal = cart.sub_total || 0;

    const tax_amount = cart.tax_amount || 0;
    const restaurant_charge_amount = cart.restaurant_charge_amount || 0;
    const discount_amount = cart.discount_amount || 0;

    const grandTotal = Number(
      (
        itemTotal +
        tax_amount +
        restaurant_charge_amount +
        platformFee +
        deliveryFee +
        discount_amount
      ).toFixed(2),
    );

    // Step 5: Update and return cart
    const updatedCart = await this.cartModel.findOneAndUpdate(
      {
        _id: cart_id,
      },
      {
        $set: {
          delivery_fee: deliveryFee,
          distance_km: distance,
          grand_total: grandTotal,
          total_pay: grandTotal,
        },
      },
      { new: true },
    );

    return {
      message: 'Cart updated with delivery fee and distance',
      data: {
        ...updatedCart.toObject(),
        restaurant: restaurant || null,
      },
    };
  }
}
