import { Injectable, Inject } from '@nestjs/common';
import { CreateFoodOrderDto } from './dto/create-food-order.dto';
import { UpdateFoodOrderDto } from './dto/update-food-order.dto';
import { _500_error, getObjectId } from 'src/common/utilities/500';
import { FoodOrder } from './entities/food-order.entity';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model, Types } from 'mongoose';
import { Cart } from '../cart/entities/cart.entity';
import { RiderAvailableDto } from 'src/riders/dto/rider-availability.dto';
import { LocationGateway } from 'src/common/utilities/locationGateway';
import { Customer } from 'src/customer/schemas/customer.schema';
// import { DishCategory } from '../dish-category/entities/dish-category.entity';
// import { DishItem } from '../dish-items/entities/dish-item.entity';
import { Rider } from 'src/riders/entities/rider.schema';
import { RidersService } from 'src/riders/riders.service';
import { log } from 'console';
import { RiderAcceptOrderDto } from 'src/order/dto/rider-accept-order.dto';
import { Restaurant } from '../restaurant/entities/restaurant.entity';
import { AcceptFoodOrderDto } from './dto/accept-food-order.dto';
import { DishItem } from '../dish-items/entities/dish-item.entity';
import Razorpay from 'razorpay';
import { Team } from '../vendor/entities/team.schema';
import { Wallet, WalletDocument } from 'src/wallet/entities/wallet.schema';
import { Vendor } from '../vendor/entities/vendor.schema';
import {
  DeviceToken,
  DeviceTokenDocument,
} from '../vendor/entities/device-token.schema';
import { RestaurantPayment } from './entities/restaurant-payment.entity';
@Injectable()
export class FoodOrderService {
  constructor(
    @Inject('FIREBASE_CUSTOMER') private readonly firebaseCustomer,
    @Inject('FIREBASE_RIDER') private readonly firebaseRider,
    @Inject('FIREBASE_VENDOR') private readonly firebaseVendor,
    @InjectModel('FoodOrder') private readonly foodOrderModel: Model<FoodOrder>,
    @InjectModel('Cart') private readonly cartModel: Model<Cart>,
    @InjectModel('Rider') private readonly riderModel: Model<Rider>,
    @InjectModel('Customer') private readonly customerModel: Model<Customer>,
    private readonly riderService: RidersService,
    private readonly location: LocationGateway,
    @InjectModel('Restaurant')
    private readonly restaurantModel: Model<Restaurant>,
    @InjectModel('DishItem') private readonly dishItemModel: Model<DishItem>,
    @InjectModel(Team.name)
    private readonly teamModel: Model<Team>,
    @InjectModel(Wallet.name)
    private readonly walletModel: Model<WalletDocument>,
    @InjectModel(Vendor.name)
    private readonly vendorModel: Model<Vendor>,
    @InjectModel(DeviceToken.name)
    private deviceTokenModel: Model<DeviceTokenDocument>,
    @InjectModel('RestaurantPayment')
    private readonly restaurantPaymentModel: Model<RestaurantPayment>,
  ) {}

  // Private helper methods
  private getWeeklyCycle(date: Date): string {
    const start = new Date(date);
    start.setDate(start.getDate() - start.getDay() + 1); // Monday
    const end = new Date(start);
    end.setDate(start.getDate() + 6); // Sunday

    const format = (d: Date) =>
      d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

    return `${format(start)} - ${format(end)}`;
  }

  private getNextWednesdayFromCycle(date: Date): Date {
    // Get Monday (start of cycle)
    const start = new Date(date);
    start.setDate(start.getDate() - start.getDay() + 1); // Monday

    // Get Sunday (end of cycle)
    const end = new Date(start);
    end.setDate(start.getDate() + 6); // Monday + 6 days = Sunday

    // Get Wednesday after end of cycle
    const payoutDate = new Date(end);
    payoutDate.setDate(end.getDate() + 3); // Sunday + 3 days = Wednesday

    return payoutDate;
  }

  async create(createFoodOrderDto: CreateFoodOrderDto, customer_id: string) {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();

    try {
      createFoodOrderDto.customer_id = getObjectId(customer_id);
      createFoodOrderDto.cart_id = getObjectId(createFoodOrderDto.cart_id);
      createFoodOrderDto.restaurant_id = getObjectId(
        createFoodOrderDto.restaurant_id,
      );

      // 🔐 Payment: Start – Fetch from Razorpay
      if (createFoodOrderDto.transaction_id) {
        try {
          // ✅ Create Razorpay instance with your API credentials
          const razorpayInstance = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID, // Use env vars for safety
            key_secret: process.env.RAZORPAY_KEY_SECRET,
          });

          // ✅ Fetch payment details from Razorpay using transaction_id
          const razorpayPayment = await razorpayInstance.payments.fetch(
            createFoodOrderDto.transaction_id,
          );

          // ✅ Attach payment info to DTO
          createFoodOrderDto.payment_status =
            razorpayPayment.status || 'Pending';
          createFoodOrderDto.payment_method_id = razorpayPayment.method || '';

          // console.log('✅ Razorpay Payment Info:', {
          //   status: razorpayPayment.status,
          //   method: razorpayPayment.method,
          //   name: razorpayPayment.email || razorpayPayment.contact,
          // });
        } catch (err) {
          console.warn('⚠️ Razorpay fetch failed:', err.message || err);
        }
      }
      // 🔐 Payment: End – Fetch from Razorpay

      // 👉 NEW: Start Here - Load cart items
      const cart = await this.cartModel
        .findById(createFoodOrderDto.cart_id)
        .lean();

      if (!cart) throw new Error('Cart not found');

      const cartrestaurant = await this.restaurantModel.findOne({
        _id: getObjectId(cart.restaurant_id),
      });

      // Generate invoice_no and order_id
      const now = new Date();
      const timestamp = now.getTime();
      const randomSuffix = Math.floor(1000 + Math.random() * 9000); // 4-digit number

      const invoiceNo = `DUUIT${timestamp.toString().slice(-6)}`;
      const orderId = `ORD${randomSuffix}${timestamp.toString().slice(-5)}`;

      createFoodOrderDto.invoice_no = invoiceNo;
      createFoodOrderDto.order_id = orderId;

      createFoodOrderDto.cart_items = cart.cart_items.map((item) => ({
        _id: item._id?.toString() ?? '',
        food_item_id: item.food_item_id?.toString(),
        food_item_name: item.food_item_name,
        food_item_image: item.food_item_image,
        food_item_price: item.food_item_price,
        varient_id: item.varient_id?.toString(),
        varient_name: item.varient_name,
        varient_price: item.varient_price,
        quantity: item.quantity,
        add_on: item.add_on ?? '',
        add_on_amount: item.add_on_amount ?? 0,
        selected_add_on: Array.isArray(item.selected_add_on)
          ? item.selected_add_on.map((addon) => ({
              addon_prod_id: addon.addon_prod_id?.toString() ?? null,
              addon_group_id: addon.addon_group_id?.toString() ?? null,
              addon_name: addon.addon_name || '',
              addon_quantity: addon.addon_quantity || 1,
              addon_price: addon.addon_price || 0,
              _id: addon._id?.toString() ?? null,
            }))
          : [],
      }));
      // 👉 NEW: End Here

      // Offer details if applied
      if (cart.is_offer_applied && cart.offer_details) {
        const offer = cart.offer_details;
        createFoodOrderDto.offer_details = {
          offer_id: offer.offer_id?.toString(),
          coupon_name: offer.coupon_name,
          type: offer.type,
          start_date: offer.start_date
            ? new Date(offer.start_date).toISOString()
            : null,
          end_date: offer.end_date
            ? new Date(offer.end_date).toISOString()
            : null,
          coupon_added_date: offer.coupon_added_date
            ? new Date(offer.coupon_added_date).toISOString()
            : null,
          coupon_type: offer.coupon_type,
          discount_value: offer.discount_value,
        };
        createFoodOrderDto.is_offer_applied = true;
        createFoodOrderDto.coupon_code = offer.coupon_name;
        createFoodOrderDto.small_order_fee = cart.small_order_fee ?? 0;
        createFoodOrderDto.original_total_amount = cart.total_pay ?? 0;
        createFoodOrderDto.total_amount = cart.grand_total ?? 0;
        createFoodOrderDto.tax_amount = cart.tax_amount ?? 0;
        createFoodOrderDto.packing_fee = cart.platform_fee ?? 0;
        createFoodOrderDto.item_sub_total_amount = cart.sub_total ?? 0;
        createFoodOrderDto.after_discount_sub_amt =
          (cart.sub_total ?? 0) - (cart.discount_amount ?? 0);
        createFoodOrderDto.coupon_amount = cart.discount_amount ?? 0;

        // Ensure distance is a string with 2 decimal places
        createFoodOrderDto.distance_from_customer = (cart.distance_km ?? 0)
          .toFixed(2)
          .toString();

        createFoodOrderDto.delivery_fee = cart.delivery_fee ?? 0;
        createFoodOrderDto.delivery_fee_gst = cart.delivery_fee_gst ?? 0;
        createFoodOrderDto.gst_percentage = cart.gst_percentage ?? 0;
        createFoodOrderDto.restaurantChargePercentage =
          cart.restaurantChargePercentage ?? 0;
        createFoodOrderDto.restaurant_charge_amount =
          cart.restaurant_charge_amount ?? 0;

        // Admin pay calculation
        const subTotal = (cart.sub_total ?? 0) - (cart.discount_amount ?? 0);
        const adminCommission = cartrestaurant.admin_commission ?? 0;
        const adminPayAmt = subTotal * (adminCommission / 100);
        createFoodOrderDto.admin_pay_amt =
          adminPayAmt + (cart.small_order_fee ?? 0);

        // Org pay amount calculation
        const orgPayAmt =
          subTotal +
          cart.tax_amount -
          cart.delivery_fee +
          cart.restaurant_charge_amount -
          adminPayAmt;

        createFoodOrderDto.org_pay_amt = orgPayAmt;

        // Update org_pay_amt in the restaurant model
        await this.restaurantModel.updateOne(
          { _id: getObjectId(cart.restaurant_id) },
          {
            $inc: { total_org_amt: orgPayAmt },
            $push: {
              payment_logs: {
                amount: orgPayAmt,
                status: createFoodOrderDto.payment_status || '', // or 'Refund', depending on flow
                date: new Date(),
                order_id: orderId,
                invoice_no: invoiceNo,
                transaction_type: 'Credit', // or 'Refund'
                transaction_id: createFoodOrderDto.transaction_id || '',
                payment_method: createFoodOrderDto.payment_method_id || '',
              },
            },
          },
        );
      } else {
        createFoodOrderDto.is_offer_applied = false;
        createFoodOrderDto.original_total_amount = cart.grand_total ?? 0;
        createFoodOrderDto.total_amount = cart.grand_total ?? 0;
        createFoodOrderDto.small_order_fee = cart.small_order_fee ?? 0;
        createFoodOrderDto.tax_amount = cart.tax_amount ?? 0;
        createFoodOrderDto.packing_fee = cart.platform_fee ?? 0;
        createFoodOrderDto.item_sub_total_amount = cart.sub_total ?? 0;
        createFoodOrderDto.after_discount_sub_amt =
          (cart.sub_total ?? 0) - (cart.discount_amount ?? 0);
        createFoodOrderDto.coupon_amount = cart.discount_amount ?? 0;
        createFoodOrderDto.distance_from_customer = (cart.distance_km ?? 0)
          .toFixed(2)
          .toString();
        createFoodOrderDto.delivery_fee = cart.delivery_fee ?? 0;
        createFoodOrderDto.delivery_fee_gst = cart.delivery_fee_gst ?? 0;
        createFoodOrderDto.gst_percentage = cart.gst_percentage ?? 0;
        createFoodOrderDto.restaurantChargePercentage =
          cart.restaurantChargePercentage ?? 0;
        createFoodOrderDto.restaurant_charge_amount =
          cart.restaurant_charge_amount ?? 0;

        const subTotal = (cart.sub_total ?? 0) - (cart.discount_amount ?? 0);
        const adminCommission = cartrestaurant.admin_commission ?? 0;
        const adminPayAmt = subTotal * (adminCommission / 100);
        createFoodOrderDto.admin_pay_amt =
          adminPayAmt + (cart.small_order_fee ?? 0);

        const orgPayAmt =
          subTotal +
          cart.tax_amount - // Restaurant collects tax
          cart.delivery_fee + // Delivery fee is passed to rider or admin
          cart.restaurant_charge_amount - // Restaurant Extra charges (e.g., packaging)
          adminPayAmt; // Admin’s cut

        createFoodOrderDto.org_pay_amt = orgPayAmt;

        // Update org_pay_amt in the restaurant model
        await this.restaurantModel.updateOne(
          { _id: getObjectId(cart.restaurant_id) },
          {
            $inc: { total_org_amt: orgPayAmt },
            $push: {
              payment_logs: {
                amount: orgPayAmt,
                status: createFoodOrderDto.payment_status || '', // or 'Refund', depending on flow
                date: new Date(),
                order_id: orderId,
                invoice_no: invoiceNo,
                transaction_type: 'Credit', // or 'Refund'
                transaction_id: createFoodOrderDto.transaction_id || '',
                payment_method: createFoodOrderDto.payment_method_id || '',
              },
            },
          },
        );
      }

      // 👉 STATUS TIMING: START - Initialize order status timestamps
      const nowDate = new Date();

      createFoodOrderDto.status_timing = {
        waiting_for_confirmation: nowDate,
        cooking: null,
        packing_processing: null,
        ready_to_pickup: null,
        picked: null,
        declined: null,
        completed: null,
        cancelled: null,
      };
      // 👉 STATUS TIMING: END

      const foodOrder = new this.foodOrderModel({ ...createFoodOrderDto });
      const savedOrder = await foodOrder.save({ session });

      await this.cartModel.findOneAndDelete(
        { _id: createFoodOrderDto.cart_id },
        { session },
      );

      // 🏦 RESTAURANT PAYMENT LOGIC
      const payoutCycle = this.getWeeklyCycle(new Date());
      const payoutDate = this.getNextWednesdayFromCycle(new Date());

      let paymentRecord = await this.restaurantPaymentModel
        .findOne({
          vendor_id: cartrestaurant.vendor_id,
          restaurant_id: cartrestaurant._id,
          payout_cycle: payoutCycle,
        })
        .session(session);

      if (!paymentRecord) {
        await this.restaurantPaymentModel.create(
          [
            {
              vendor_id: cartrestaurant.vendor_id,
              restaurant_id: cartrestaurant._id,
              payout_cycle: payoutCycle,
              total_week_order: 1,
              payout_date: payoutDate,
              payout_amt: savedOrder.org_pay_amt,
              status: 'pending',
              order_log: [
                {
                  order_id: orderId,
                  order_status: savedOrder.payment_status,
                  order_date: nowDate,
                  invoice_id: invoiceNo,
                  payment_id: createFoodOrderDto.transaction_id || '',
                  refund_id: '',
                },
              ],
            },
          ],
          { session },
        );
      } else {
        await this.restaurantPaymentModel.updateOne(
          { _id: paymentRecord._id },
          {
            $inc: {
              total_week_order: 1,
              payout_amt: savedOrder.org_pay_amt,
            },
            $push: {
              order_log: {
                order_id: orderId,
                order_status: savedOrder.payment_status,
                order_date: nowDate,
                invoice_id: invoiceNo,
                payment_id: createFoodOrderDto.transaction_id || '',
                refund_id: '',
              },
            },
          },
          { session },
        );
      }

      // 🧑‍💼 Load customer info
      const customer = await this.customerModel.findById(customer_id).lean();

      // 🔔 Send notification to vendor
      await this.sendVendorOrderNotification(
        cartrestaurant.vendor_id?.toString(),
        savedOrder,
        cartrestaurant,
        customer,
      );

      await session.commitTransaction();
      session.endSession();

      return savedOrder;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      console.error('❌ Order Creation Failed:', err.message);
      throw new Error('Order Creation Failed');
    }
  }

  private async sendVendorOrderNotification(
    vendorId: string,
    order: any,
    restaurant: any,
    customer: any,
  ) {
    const tokens = await this.deviceTokenModel.find({
      restaurant_id: restaurant?._id,
      fcm_token: { $ne: null },
    });

    if (!tokens || tokens.length === 0) {
      console.log(
        `⚠️ No FCM tokens found for team members of vendor ${vendorId} and restaurant ${restaurant?._id}`,
      );
      return;
    }

    // Prepare all send promises
    const sendPromises = tokens.map((tokenDoc) => {
      const token = tokenDoc.fcm_token;

      const notificationData = {
        _id: order._id?.toString() || '',
        order_id: order.order_id?.toString() || '',
        invoice_no: order.invoice_no?.toString() || '',
        total_amount: order.total_amount?.toString() || '',
        payment_status: order.payment_status?.toString() || '',
        customer_name: customer?.name?.toString() || '',
        customer_phone: customer?.phone?.toString() || '',
        restaurant_name: restaurant?.name?.toString() || '',
        restaurant_location: restaurant?.address?.toString() || '',
        restaurant_id: restaurant?._id?.toString() || '',
      };

      const message = {
        token,
        notification: {
          title: '🍽️ New Food Order Received',
          body: `Order #${order.order_id} has been placed by ${customer?.name || 'a customer'}. Please confirm promptly.`,
        },
        data: {
          notification_data: JSON.stringify(notificationData),
          route: 'newOrder',
        },
        android: {
          priority: 'high',
          notification: {
            icon: 'ic_launcher',
            color: '#FF5733',
          },
        },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              // alert: { title, body },
              'content-available': 1,
            },
          },
        },
      };

      return this.firebaseVendor
        .messaging()
        .send(message)
        .then((response) => {
          console.log(`✅ Notification sent to token: ${token}`, response);
        })
        .catch((err) => {
          console.error(
            `❌ Error sending notification to token: ${token}`,
            err.message,
          );
        });
    });

    // Run all sends in parallel
    await Promise.all(sendPromises);
  }

  async findAll(restaurant_id, order_type) {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();

    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Start of today (midnight)

      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1); // Start of tomorrow

      const matchCondition: any = {
        createdAt: {
          $gte: today,
          $lt: tomorrow,
        },
      };

      if (restaurant_id) {
        matchCondition.restaurant_id = getObjectId(restaurant_id);
      }

      if (order_type === 'new_order') {
        matchCondition.status = 'waiting_for_confirmation';
      } else if (order_type === 'accept_order') {
        matchCondition.status = {
          $nin: ['waiting_for_confirmation', 'declined', 'completed'],
        };
      }

      const orders = await this.foodOrderModel.aggregate([
        {
          $match: matchCondition,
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
            from: 'customers',
            localField: 'customer_id',
            foreignField: '_id',
            as: 'customer',
          },
        },
        {
          $unwind: {
            path: '$customer',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'dish-item',
            localField: 'cart_items.food_item_id',
            foreignField: '_id',
            as: 'food_items',
          },
        },
        {
          $sort: { createdAt: -1 }, // Sort by most recent first
        },
        {
          $project: {
            _id: 1,
            customer_id: 1,
            restaurant_id: 1,
            rider_id: 1,
            cart_id: 1,
            cart_items: 1,
            status: 1,
            payment_mode: 1,
            payment_status: 1,
            total_amount: 1,
            sub_total: 1,
            discount_amount: 1,
            tax_amount: 1,
            delivery_charge: 1,
            delivery_address: 1,
            createdAt: 1,
            updatedAt: 1,
            restaurant: {
              _id: 1,
              name: 1,
              image: 1,
              contact_number: 1,
              address: 1,
              location: 1,
              food_rating_avg: 1,
              packaging_rating_avg: 1,
              taste_rating_avg: 1,
              total_food_reviews: 1,
              value_rating_avg: 1,
            },
            customer: {
              _id: 1,
              name: 1,
              email: 1,
              phone: 1,
              profile_pic: 1,
            },
            food_items: 1,
            order_time_elapsed_minutes: {
              $divide: [{ $subtract: [new Date(), '$createdAt'] }, 60000],
            },
          },
        },
      ]);

      const summary = {
        total_orders: orders.length,
        total_revenue: orders.reduce(
          (sum, order) => sum + (order.total_amount || 0),
          0,
        ),
        avg_order_value:
          orders.length > 0
            ? orders.reduce(
                (sum, order) => sum + (order.total_amount || 0),
                0,
              ) / orders.length
            : 0,
        orders_by_status: {},
      };

      // Count orders by status
      orders.forEach((order) => {
        const status = order.status || 'unknown';
        summary.orders_by_status[status] =
          (summary.orders_by_status[status] || 0) + 1;
      });

      await session.commitTransaction();
      session.endSession();

      return {
        orders,
        summary,
        date: today,
      };
    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      console.error('Error fetching orders:', error);
      throw new Error('Failed to fetch orders');
    }
  }

  async findOne(food_item_id) {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.foodOrderModel.findOne({
        _id: getObjectId(food_item_id),
      });
      await session.commitTransaction();
      session.endSession();
      return data;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error();
    }
  }

  async getTrackingOrder(user_id) {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();

    try {
      const orders = await this.foodOrderModel.aggregate([
        {
          $match: {
            customer_id: getObjectId(user_id),
            status: { $nin: ['declined', 'completed', 'cancelled'] },
          },
        },
        { $sort: { createdAt: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'restaurants',
            localField: 'restaurant_id',
            foreignField: '_id',
            as: 'restaurant',
          },
        },
        { $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'riders',
            localField: 'rider_id',
            foreignField: '_id',
            as: 'rider',
          },
        },
        { $unwind: { path: '$rider', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'customers',
            localField: 'customer_id',
            foreignField: '_id',
            as: 'customer',
          },
        },
        { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
      ]);

      // STEP 1: Extract all food_item_ids
      const foodItemIds = [
        ...new Set(
          orders.flatMap((order) =>
            (order.cart_items || []).map((item) =>
              item.food_item_id?.toString(),
            ),
          ),
        ),
      ];

      // STEP 2: Fetch food item details
      const foodItems = await this.dishItemModel
        .find({ _id: { $in: foodItemIds.map((id) => getObjectId(id)) } })
        .select('_id name image')
        .lean();

      const foodItemsMap = {};
      for (const food of foodItems) {
        foodItemsMap[food._id.toString()] = food;
      }

      // STEP 3: Format orders
      const formattedOrders = [];

      const haversine = (lat1, lon1, lat2, lon2) => {
        const R = 6371000;
        const toRad = (val) => (val * Math.PI) / 180;
        const dLat = toRad(lat2 - lat1);
        const dLon = toRad(lon2 - lon1);
        const a =
          Math.sin(dLat / 2) ** 2 +
          Math.cos(toRad(lat1)) *
            Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      };

      for (const order of orders) {
        let restLat = null;
        let restLng = null;
        let riderToRestaurantKm = 0;
        let restaurantToCustomerKm = 0;
        let totalDistanceKm = 0;

        if (
          Array.isArray(order.restaurant?.location?.coordinates) &&
          order.restaurant.location.coordinates.length === 2
        ) {
          [restLng, restLat] = order.restaurant.location.coordinates;

          const riderLat = Number(order.rider?.current_location?.lat);
          const riderLng = Number(order.rider?.current_location?.lng);

          if (!isNaN(riderLat) && !isNaN(riderLng)) {
            riderToRestaurantKm = +(
              haversine(riderLat, riderLng, restLat, restLng) / 1000
            ).toFixed(2);
          }

          const custGeo = order.delivery_address?.geo_location;
          if (
            custGeo &&
            !isNaN(Number(custGeo.lat)) &&
            !isNaN(Number(custGeo.lng))
          ) {
            restaurantToCustomerKm = +(
              haversine(
                restLat,
                restLng,
                Number(custGeo.lat),
                Number(custGeo.lng),
              ) / 1000
            ).toFixed(2);
          }

          totalDistanceKm = +(
            riderToRestaurantKm + restaurantToCustomerKm
          ).toFixed(2);
        }

        // STEP 4: Enrich cartitems with food item name/image
        const enrichedCartItems = (order.cart_items || []).map((item) => {
          const food = foodItemsMap[item.food_item_id?.toString()];
          return {
            ...item,
            food_item_name: food?.name || '',
            food_item_image: food?.image || '',
          };
        });

        formattedOrders.push({
          _id: order._id,
          order_type: 'food',
          status: order.status,
          arrival_time: order.arrival_time,
          eta_minutes: order.eta_minutes,
          total_amount: order.total_amount,
          payment_mode: order.payment_method_id,
          order_id: order.order_id,
          parcel_otp: null,
          secure: false,
          rider_id: order.rider?._id ?? null,
          customer_id: order.customer?._id ?? null,
          createdAt: order.createdAt ?? null,
          updatedAt: order.updatedAt ?? null,
          refund_amt: order.total_amount ?? 0,
          refund_status: order.refund_status ?? '',
          cartitems: enrichedCartItems,
          sender_address: {
            note: 'Restaurant Details',
            name: order.restaurant?.name ?? '',
            phone: order.restaurant?.phone ?? '',
            address: order.restaurant?.address ?? '',
            geo_location: {
              lat: restLat ?? null,
              lng: restLng ?? null,
            },
          },
          receiver_address: order.delivery_address || null,
          rider: {
            _id: order.rider?._id ?? null,
            phone: order.rider?.phone ?? '',
            email: order.rider?.email ?? '',
            name: order.rider?.name ?? '',
            gender: order.rider?.gender ?? '',
            current_location: order.rider?.current_location ?? {},
            profile_pic: order.rider?.profile_pic ?? '',
            vehicle_info: order.rider?.vehicle_info ?? {},
            riderReviews: {
              review_count: order.rider?.review_count ?? 0,
              average_rating: order.rider?.average_rating ?? 0,
            },
          },
          customer: {
            _id: order.customer?._id ?? null,
            name: order.customer?.name ?? '',
            email: order.customer?.email ?? '',
            phone: order.customer?.phone ?? '',
            profile_pic: order.customer?.profile_pic ?? '',
          },
          restaurant: {
            _id: order.restaurant?._id ?? null,
            name: order.restaurant?.name ?? '',
            phone: order.restaurant?.phone ?? '',
            address: order.restaurant?.address ?? '',
            geo_location: order.restaurant?.location?.coordinates ?? [],
            logo: order.restaurant?.banner ?? '',
          },
          riderToRestaurantKm,
          restaurantToCustomerKm,
          totalRiderRestaurantCustomerKm: totalDistanceKm,
          billing_detail: {
            delivery_fee: order.delivery_fee ?? 0,
            discount: order.coupon_amount ?? 0,
            distance_fee: order.distance_from_customer ?? 0,
            gst_fee: order.tax_amount ?? 0,
            platform_fee: order.packing_fee ?? 0,
            item_sub_total_amount: order.item_sub_total_amount ?? 0,
            after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
            total_amount: order.total_amount ?? 0,
            coupon_code: order.coupon_code ?? '',
            coupon_amount: order.coupon_amount ?? 0,
            restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
            payment_method_id: order.payment_method_id ?? '',
            transaction_id: order.transaction_id ?? '',
            payment_status: order.payment_status ?? '',
            invoice_no: order.invoice_no ?? '',
            tax_amount: order.tax_amount ?? '',
          },
        });
      }

      await session.commitTransaction();
      session.endSession();
      return formattedOrders;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw err;
    }
  }

  async getTeamMemberById(teamId) {
    const teamMember = await this.teamModel
      .findOne({ _id: getObjectId(teamId) })
      .populate('vendor_id', 'name email phone')
      .exec();

    return teamMember;
  }

  async getWaitingOrdersByRestaurant(restaurantId: string) {
    const istOffsetMs = 5.5 * 60 * 60 * 1000; // IST = UTC + 5:30
    const nowUTC = new Date();
    const istNow = new Date(nowUTC.getTime() + istOffsetMs);
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

    const outdatedOrders = await this.foodOrderModel.find({
      restaurant_id: new Types.ObjectId(restaurantId),
      status: 'waiting_for_confirmation',
      createdAt: { $lte: fiveMinutesAgo },
    });

    for (const order of outdatedOrders) {
      if (!order.status_timing) {
        order.status_timing = {
          waiting_for_confirmation: null,
          cooking: null,
          packing_processing: null,
          ready_to_pickup: null,
          picked: null,
          declined: null,
          completed: null,
          cancelled: null,
          refund_initiated: null,
          refund_completed: null,
        };
      }

      if (order.status_timing.cancelled) continue;

      const refundAmount = order.org_pay_amt || 0;

      order.status = 'declined';
      order.reason_of_cancellation =
        'Auto-declined due to no response from restaurant within 5 minutes.';
      order.status_timing.declined = istNow;
      order.status_timing.refund_initiated = istNow;
      order.refund_amt = order.total_amount || 0;
      order.refund_status = 'initiated';

      // 👉 Start Razorpay Refund Logic
      let refund = null; // 🆕 <-- Declare here so it's accessible outside try bloc
      if (order.transaction_id) {
        const Razorpay = require('razorpay');
        const razorpay = new Razorpay({
          key_id: process.env.RAZORPAY_KEY_ID,
          key_secret: process.env.RAZORPAY_KEY_SECRET,
        });

        const refund_amount = Math.round(refundAmount * 100); // in paise
        const refundTotalAmt = Math.round(order.total_amount * 100); // in paise

        try {
          const refund = await razorpay.payments.refund(order.transaction_id, {
            amount: refundTotalAmt,
          });
          console.log(`✅ Refund success for order ${order._id}:`, refund.id);
          order.refund_status = 'initiated';
          order.razorpay_refund_id = refund.id;
          order.status_timing.refund_completed = istNow;
        } catch (refundErr) {
          console.error(
            `❌ Razorpay refund failed for order ${order._id}:`,
            refundErr?.error?.description || refundErr.message,
          );
          order.refund_status = 'failed';
        }
      }
      // 👉 End Razorpay Refund Logic

      await order.save();

      const refundLog = {
        amount: refundAmount,
        status: 'refund',
        date: istNow,
        order_id: order.order_id,
        invoice_no: order.invoice_no,
        transaction_id: order.transaction_id,
        transaction_type: 'Debit',
        payment_method: order.payment_method_id || '',
        refund_id: refund?.id || null, // 🆕 safer access using optional chaining
      };

      await this.restaurantModel.updateOne(
        { _id: order.restaurant_id },
        {
          $push: { payment_logs: refundLog },
          $inc: { total_org_amt: -refundAmount },
        },
      );
    }
    const waitingOrders = await this.foodOrderModel
      .find({
        restaurant_id: new Types.ObjectId(restaurantId),
        status: 'waiting_for_confirmation',
      })
      .populate({
        path: 'restaurant_id',
        model: 'Restaurant',
      })
      .sort({ createdAt: -1 })
      .lean(); // convert to plain objects

    // Collect all unique food_item_ids
    const allFoodItemIds = new Set<string>();
    for (const order of waitingOrders) {
      const cartItems = order.cart_items || [];
      cartItems.forEach((ci: any) => {
        if (ci.food_item_id) {
          allFoodItemIds.add(ci.food_item_id.toString());
        }
      });
    }

    // Fetch all food item details
    const foodItems = await this.dishItemModel
      .find({ _id: { $in: Array.from(allFoodItemIds) } })
      .select('_id name image veg_nonveg')
      .lean();

    const foodItemMap = new Map<string, any>();
    foodItems.forEach((item) => {
      foodItemMap.set(item._id.toString(), item);
    });

    // Attach food item details to cart items and rename restaurant_id
    const enrichedOrders = waitingOrders.map((order) => {
      const enrichedCartItems = (order.cart_items || []).map((ci: any) => {
        const foodItem = foodItemMap.get(ci.food_item_id?.toString()) || {};
        return {
          ...ci,
          food_item_name: foodItem.name || null,
          food_item_image: foodItem.image || null,
          veg_nonveg: foodItem.veg_nonveg || null,
        };
      });
      const billing_detail = {
        delivery_fee: order.delivery_fee ?? 0,
        discount: order.coupon_amount ?? 0,
        distance_fee: order.distance_from_customer ?? 0,
        gst_fee: order.tax_amount ?? 0,
        platform_fee: order.packing_fee ?? 0,
        item_sub_total_amount: order.item_sub_total_amount ?? 0,
        after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
        total_amount: order.total_amount ?? 0,
        coupon_code: order.coupon_code ?? '',
        coupon_amount: order.coupon_amount ?? 0,
        restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
        payment_method_id: order.payment_method_id ?? '',
        transaction_id: order.transaction_id ?? '',
        payment_status: order.payment_status ?? '',
        invoice_no: order.invoice_no ?? '',
        tax_amount: order.tax_amount ?? '',
      };

      return {
        ...order,
        restaurant: order.restaurant_id,
        cart_items: enrichedCartItems,
        billing_detail,
      };
    });

    return enrichedOrders;
  }

  // async update(updateFoodOrderDto: UpdateFoodOrderDto) {
  //   const session = await this.foodOrderModel.db.startSession();
  //   session.startTransaction();

  //   let updatedOrder: any; // <-- needed outside try block

  //   try {
  //     const currentOrder: any = await this.foodOrderModel.findOne({
  //       _id: getObjectId(updateFoodOrderDto.food_order_id),
  //     });

  //     if (!currentOrder) {
  //       await session.abortTransaction();
  //       return 'ORDER_NOT_FOUND';
  //     }

  //     // ✅ START: Restrict status change to only allowed values for restaurant
  //     const allowedStatuses = ['cooking', 'packing_processing', 'declined'];
  //     if (
  //       updateFoodOrderDto.status &&
  //       !allowedStatuses.includes(updateFoodOrderDto.status)
  //     ) {
  //       await session.abortTransaction();
  //       return 'STATUS_CHANGE_NOT_ALLOWED';
  //     }
  //     // ✅ END: Restrict status change to only allowed values for restaurant

  //     const istOffsetMs = 5.5 * 60 * 60 * 1000;
  //     const nowUTC = new Date();
  //     const istNow = new Date(nowUTC.getTime() + istOffsetMs);

  //     // Order acceptance timeout validation
  //     if (
  //       currentOrder.status === 'waiting_for_confirmation' &&
  //       updateFoodOrderDto.status === 'cooking'
  //     ) {
  //       const creationTime = currentOrder.createdAt;
  //       const currentTime = new Date();
  //       const timeElapsedMinutes =
  //         (currentTime.getTime() - creationTime.getTime()) / (1000 * 60);

  //       if (timeElapsedMinutes > 5) {
  //         const refundAmount = currentOrder.org_pay_amt || 0;

  //         // Update status_timing
  //         const existingTiming = currentOrder.status_timing || {};
  //         existingTiming['declined'] = istNow;
  //         existingTiming['refund_initiated'] = istNow;

  //         // Update order to declined and initiate refund
  //         await this.foodOrderModel.updateOne(
  //           { _id: currentOrder._id },
  //           {
  //             $set: {
  //               status: 'declined',
  //               refund_amt: refundAmount,
  //               refund_status: 'initiated',
  //               status_timing: existingTiming,
  //             },
  //           },
  //           { session },
  //         );
  //         // 🆕 START: Razorpay Refund Logic
  //         let refund = null;
  //         if (currentOrder.transaction_id) {
  //           const Razorpay = require('razorpay');
  //           const razorpay = new Razorpay({
  //             key_id: process.env.RAZORPAY_KEY_ID,
  //             key_secret: process.env.RAZORPAY_KEY_SECRET,
  //           });

  //           const refund_amount = Math.round(refundAmount * 100);
  //           const refundTotalAmt = Math.round(currentOrder.total_amount * 100);
  //           try {
  //             refund = await razorpay.payments.refund(
  //               currentOrder.transaction_id,
  //               {
  //                 amount: refundTotalAmt,
  //               },
  //             );
  //             console.log(
  //               `✅ Refund success for order ${currentOrder._id}:`,
  //               refund.id,
  //             );
  //             currentOrder.refund_status = 'initiated';
  //             currentOrder.razorpay_refund_id = refund.id;
  //             currentOrder.status_timing.refund_completed = istNow;
  //           } catch (refundErr) {
  //             console.error(
  //               `❌ Razorpay refund failed for order ${currentOrder._id}:`,
  //               refundErr?.error?.description || refundErr.message,
  //             );
  //             currentOrder.refund_status = 'failed';
  //           }

  //           await currentOrder.save({ session });
  //         }

  //         const refundLog = {
  //           amount: refundAmount,
  //           status: 'refund',
  //           date: istNow,
  //           order_id: currentOrder.order_id,
  //           invoice_no: currentOrder.invoice_no,
  //           transaction_id: currentOrder.transaction_id,
  //           transaction_type: 'Debit',
  //           payment_method: currentOrder.payment_method_id || '',
  //           refund_id: refund?.id || null,
  //         };
  //         // 🆕 END: Razorpay Refund Logic

  //         await this.restaurantModel.updateOne(
  //           { _id: currentOrder.restaurant_id },
  //           {
  //             $push: { payment_logs: refundLog },
  //             $inc: { total_org_amt: -refundAmount },
  //           },
  //           { session },
  //         );
  //         await session.abortTransaction();
  //         return 'ORDER_ACCEPTANCE_TIMEOUT';
  //       }
  //     }

  //     const statusList = [
  //       'cooking',
  //       'packing_processing',
  //       // 'ready_to_pickup',
  //       // 'picked',
  //       'declined',
  //       // 'completed',
  //     ];

  //     if (
  //       updateFoodOrderDto.status &&
  //       updateFoodOrderDto.status !== currentOrder.status &&
  //       statusList.includes(updateFoodOrderDto.status)
  //     ) {
  //       const existingTiming = currentOrder.status_timing || {
  //         waiting_for_confirmation: null,
  //         cooking: null,
  //         packing_processing: null,
  //         ready_to_pickup: null,
  //         picked: null,
  //         declined: null,
  //         completed: null,
  //         cancelled: null,
  //       };

  //       if (!existingTiming[updateFoodOrderDto.status]) {
  //         existingTiming[updateFoodOrderDto.status] = istNow;
  //       }

  //       // ✅ REFUND LOGIC — ONLY IF DECLINED
  //       if (updateFoodOrderDto.status === 'declined') {
  //         const refundAmount = currentOrder.org_pay_amt || 0;

  //         updateFoodOrderDto.refund_amt = currentOrder.total_amount || 0;
  //         updateFoodOrderDto.refund_status = 'initiated';
  //         existingTiming['refund_initiated'] = istNow;

  //         let refund = null;
  //         if (currentOrder.transaction_id) {
  //           const Razorpay = require('razorpay');
  //           const razorpay = new Razorpay({
  //             key_id: process.env.RAZORPAY_KEY_ID,
  //             key_secret: process.env.RAZORPAY_KEY_SECRET,
  //           });

  //           const refund_amount = Math.round(refundAmount * 100);

  //           const refundTotalAmt = Math.round(currentOrder.total_amount * 100);
  //           try {
  //             refund = await razorpay.payments.refund(
  //               currentOrder.transaction_id,
  //               {
  //                 amount: refundTotalAmt,
  //               },
  //             );
  //             console.log(
  //               `✅ Refund success for order ${currentOrder._id}:`,
  //               refund.id,
  //             );
  //             currentOrder.refund_status = 'initiated';
  //             currentOrder.razorpay_refund_id = refund.id;
  //             currentOrder.status_timing.refund_completed = istNow;
  //           } catch (refundErr) {
  //             console.error(
  //               `❌ Razorpay refund failed for order ${currentOrder._id}:`,
  //               refundErr?.error?.description || refundErr.message,
  //             );
  //             currentOrder.refund_status = 'failed';
  //           }

  //           await currentOrder.save({ session });
  //         }

  //         const refundLog = {
  //           amount: refundAmount,
  //           status: 'refund',
  //           date: istNow,
  //           order_id: currentOrder.order_id,
  //           invoice_no: currentOrder.invoice_no,
  //           transaction_id: currentOrder.transaction_id,
  //           transaction_type: 'Debit',
  //           payment_method: currentOrder.payment_method_id || '',
  //           refund_id: refund?.id || null,
  //         };

  //         await this.restaurantModel.updateOne(
  //           { _id: currentOrder.restaurant_id },
  //           {
  //             $push: { payment_logs: refundLog },
  //             $inc: { total_org_amt: -refundAmount },
  //           },
  //           { session },
  //         );
  //       }

  //       // 🔽 START: Prevent cooking → packing_processing if no rider is assigned
  //       if (
  //         currentOrder.status === 'packing_processing' &&
  //         !currentOrder.rider_id
  //       ) {
  //         updatedOrder = await this.foodOrderModel
  //           .findOneAndUpdate(
  //             { _id: getObjectId(updateFoodOrderDto.food_order_id) },
  //             { $set: { ...updateFoodOrderDto } },
  //             { new: true },
  //           )
  //           .populate({
  //             path: 'restaurant_id',
  //             model: 'Restaurant',
  //           });
  //         await this.findRiderForFoodOrder(updatedOrder);
  //         await session.abortTransaction();
  //         return 'RIDER_NOT_ASSIGNED';
  //       }
  //       // 🔼 END: Prevent cooking → packing_processing if no rider is assigned

  //       updateFoodOrderDto.status_timing = existingTiming;
  //     }

  //     if (updateFoodOrderDto.status !== 'cooking') {
  //       delete updateFoodOrderDto.cooking_time;
  //     }

  //     updatedOrder = await this.foodOrderModel
  //       .findOneAndUpdate(
  //         { _id: getObjectId(updateFoodOrderDto.food_order_id) },
  //         { $set: { ...updateFoodOrderDto } },
  //         { new: true },
  //       )
  //       .populate({
  //         path: 'restaurant_id',
  //         model: 'Restaurant',
  //       });

  //     await session.commitTransaction(); // ✅ COMMIT TRANSACTION FIRST
  //   } catch (err) {
  //     await session.abortTransaction(); // ✅ ONLY IF NOT COMMITTED
  //     session.endSession(); // ✅ Ensure cleanup here for errors
  //     console.error('Update transaction error:', err);
  //     throw new Error('Failed to update order status');
  //   } finally {
  //     session.endSession(); // ✅ ALWAYS CLOSE SESSION
  //   }

  //   // 🔽 START: ADDITION FOR ENRICHING RESPONSE WITH FOOD ITEM DETAILS 🔽
  //   const obj = updatedOrder.toObject() as any;
  //   obj.restaurant = obj.restaurant_id;
  //   delete obj.restaurant_id;

  //   // Add food item details to cart_items
  //   const allFoodItemIds = new Set<string>();
  //   const cartItems = obj.cart_items || [];

  //   cartItems.forEach((ci: any) => {
  //     if (ci.food_item_id) {
  //       allFoodItemIds.add(ci.food_item_id.toString());
  //     }
  //   });

  //   const foodItems = await this.dishItemModel
  //     .find({ _id: { $in: Array.from(allFoodItemIds) } })
  //     .select('_id name image veg_nonveg')
  //     .lean();

  //   const foodItemMap = new Map<string, any>();
  //   foodItems.forEach((item) => {
  //     foodItemMap.set(item._id.toString(), item);
  //   });

  //   obj.cart_items = cartItems.map((ci: any) => {
  //     const foodItem = foodItemMap.get(ci.food_item_id?.toString()) || {};
  //     return {
  //       ...ci,
  //       food_item_name: foodItem.name || null,
  //       food_item_image: foodItem.image || null,
  //       veg_nonveg: foodItem.veg_nonveg || null,
  //     };
  //   });
  //   // 🔼 END: ADDITION FOR ENRICHING RESPONSE WITH FOOD ITEM DETAILS 🔼

  //   //  🚀 Trigger rider logic only if status is `packing_processing`
  //   if (obj.rider_id == null) {
  //     if (
  //       ['packing_processing', 'ready_to_pickup'].includes(
  //         updateFoodOrderDto.status,
  //       )
  //     ) {
  //       await this.findRiderForFoodOrder(updatedOrder);
  //     }
  //   }

  //   if (updateFoodOrderDto.status === 'ready_to_pickup') {
  //     await this.sendOrderPickupNotificationRider(updatedOrder); // or whatever is required
  //   }

  //   // ✅ Send customer notification (after session is safely committed)
  //   if (updateFoodOrderDto.status !== 'ready_to_pickup') {
  //     await this.sendOrderStatusNotification(updatedOrder, obj);
  //   }

  //   return obj;
  // }

  async update(updateFoodOrderDto: UpdateFoodOrderDto) {
    const session = await this.foodOrderModel.db.startSession();

    let updatedOrder: any;

    const transactionResults = await session.withTransaction(async () => {
      const currentOrder = await this.foodOrderModel.findOne({
        _id: getObjectId(updateFoodOrderDto.food_order_id),
      });

      if (!currentOrder) return 'ORDER_NOT_FOUND';

      const allowedStatuses = ['cooking', 'packing_processing', 'declined'];
      if (
        updateFoodOrderDto.status &&
        !allowedStatuses.includes(updateFoodOrderDto.status)
      ) {
        return 'STATUS_CHANGE_NOT_ALLOWED';
      }

      const istOffsetMs = 5.5 * 60 * 60 * 1000;
      const nowUTC = new Date();
      const istNow = new Date(nowUTC.getTime() + istOffsetMs);

      if (
        currentOrder.status === 'waiting_for_confirmation' &&
        updateFoodOrderDto.status === 'cooking'
      ) {
        const timeElapsedMinutes =
          (new Date().getTime() - currentOrder.createdAt.getTime()) /
          (1000 * 60);

        if (timeElapsedMinutes > 5) {
          const refundAmount = currentOrder.org_pay_amt || 0;
          const existingTiming = currentOrder.status_timing || {};
          existingTiming['declined'] = istNow;
          existingTiming['refund_initiated'] = istNow;

          let refund = null;
          if (currentOrder.transaction_id) {
            const Razorpay = require('razorpay');
            const razorpay = new Razorpay({
              key_id: process.env.RAZORPAY_KEY_ID,
              key_secret: process.env.RAZORPAY_KEY_SECRET,
            });

            const refundTotalAmt = Math.round(currentOrder.total_amount * 100);
            try {
              refund = await razorpay.payments.refund(
                currentOrder.transaction_id,
                { amount: refundTotalAmt },
              );
              console.log(
                `✅ Refund success for order ${currentOrder._id}:`,
                refund.id,
              );
            } catch (refundErr) {
              console.error(
                `❌ Razorpay refund failed for order ${currentOrder._id}:`,
                refundErr?.error?.description || refundErr.message,
              );
            }
          }

          const refundLog = {
            amount: refundAmount,
            status: 'refund',
            date: istNow,
            order_id: currentOrder.order_id,
            invoice_no: currentOrder.invoice_no,
            transaction_id: currentOrder.transaction_id,
            transaction_type: 'Debit',
            payment_method: currentOrder.payment_method_id || '',
            refund_id: refund?.id || null,
          };

          await this.restaurantModel.updateOne(
            { _id: currentOrder.restaurant_id },
            {
              $push: { payment_logs: refundLog },
              $inc: { total_org_amt: -refundAmount },
            },
            { session },
          );

          await this.foodOrderModel.updateOne(
            { _id: currentOrder._id },
            {
              $set: {
                status: 'declined',
                refund_amt: refundAmount,
                refund_status: 'initiated',
                status_timing: existingTiming,
                razorpay_refund_id: refund?.id,
              },
            },
            { session },
          );

          return 'ORDER_ACCEPTANCE_TIMEOUT';
        }
      }

      const statusList = ['cooking', 'packing_processing', 'declined'];

      if (
        updateFoodOrderDto.status &&
        updateFoodOrderDto.status !== currentOrder.status &&
        statusList.includes(updateFoodOrderDto.status)
      ) {
        const existingTiming = currentOrder.status_timing || {
          waiting_for_confirmation: null,
          cooking: null,
          packing_processing: null,
          ready_to_pickup: null,
          picked: null,
          declined: null,
          completed: null,
          cancelled: null,
        };

        if (!existingTiming[updateFoodOrderDto.status]) {
          existingTiming[updateFoodOrderDto.status] = istNow;
        }

        if (updateFoodOrderDto.status === 'declined') {
          const refundAmount = currentOrder.org_pay_amt || 0;
          updateFoodOrderDto.refund_amt = currentOrder.total_amount || 0;
          updateFoodOrderDto.refund_status = 'initiated';
          existingTiming['refund_initiated'] = istNow;

          let refund = null;
          let refund_status = 'initiated';
          let razorpay_refund_id = null;

          if (currentOrder.transaction_id) {
            const Razorpay = require('razorpay');
            const razorpay = new Razorpay({
              key_id: process.env.RAZORPAY_KEY_ID,
              key_secret: process.env.RAZORPAY_KEY_SECRET,
            });

            const refundTotalAmt = Math.round(currentOrder.total_amount * 100);
            try {
              refund = await razorpay.payments.refund(
                currentOrder.transaction_id,
                { amount: refundTotalAmt },
              );
              console.log(
                `✅ Refund success for order ${currentOrder._id}:`,
                refund.id,
              );

              refund_status = 'initiated';
              razorpay_refund_id = refund.id;
              existingTiming['refund_completed'] = istNow;
            } catch (refundErr) {
              console.error(
                `❌ Razorpay refund failed for order ${currentOrder._id}:`,
                refundErr?.error?.description || refundErr.message,
              );
              refund_status = 'failed';
            }

            await this.foodOrderModel.updateOne(
              { _id: currentOrder._id },
              {
                $set: {
                  refund_status: refund_status,
                  razorpay_refund_id: razorpay_refund_id,
                  status_timing: existingTiming,
                },
              },
              { session },
            );
          }

          const refundLog = {
            amount: refundAmount,
            status: 'refund',
            date: istNow,
            order_id: currentOrder.order_id,
            invoice_no: currentOrder.invoice_no,
            transaction_id: currentOrder.transaction_id,
            transaction_type: 'Debit',
            payment_method: currentOrder.payment_method_id || '',
            refund_id: refund?.id || null,
          };

          await this.restaurantModel.updateOne(
            { _id: currentOrder.restaurant_id },
            {
              $push: { payment_logs: refundLog },
              $inc: { total_org_amt: -refundAmount },
            },
            { session },
          );
        }

        if (
          currentOrder.status === 'packing_processing' &&
          !currentOrder.rider_id
        ) {
          updatedOrder = await this.foodOrderModel
            .findOneAndUpdate(
              { _id: getObjectId(updateFoodOrderDto.food_order_id) },
              { $set: { ...updateFoodOrderDto } },
              { new: true, session },
            )
            .populate({ path: 'restaurant_id', model: 'Restaurant' });

          await this.findRiderForFoodOrder(updatedOrder);
          return 'RIDER_NOT_ASSIGNED';
        }

        updateFoodOrderDto.status_timing = existingTiming;
      }

      if (updateFoodOrderDto.status !== 'cooking') {
        delete updateFoodOrderDto.cooking_time;
      }

      updatedOrder = await this.foodOrderModel
        .findOneAndUpdate(
          { _id: getObjectId(updateFoodOrderDto.food_order_id) },
          { $set: { ...updateFoodOrderDto } },
          { new: true, session },
        )
        .populate({ path: 'restaurant_id', model: 'Restaurant' });

      return 'OK';
    });

    session.endSession();

    if (
      [
        'ORDER_NOT_FOUND',
        'STATUS_CHANGE_NOT_ALLOWED',
        'ORDER_ACCEPTANCE_TIMEOUT',
        'RIDER_NOT_ASSIGNED',
      ].includes(transactionResults)
    ) {
      return transactionResults;
    }

    if (!updatedOrder) return null;

    const obj = updatedOrder.toObject();
    obj.restaurant = obj.restaurant_id;
    delete obj.restaurant_id;

    const cartItems = obj.cart_items || [];
    const uniqueIds = new Set<string>();
    for (const item of cartItems) {
      if (item.food_item_id) uniqueIds.add(item.food_item_id.toString());
    }

    const foodItems = await this.dishItemModel
      .find({ _id: { $in: Array.from(uniqueIds) } })
      .select('_id name image veg_nonveg')
      .lean();

    const itemMap = new Map<string, any>();
    foodItems.forEach((item) => {
      itemMap.set(item._id.toString(), item);
    });

    obj.cart_items = cartItems.map((ci: any) => {
      const foodItem = itemMap.get(ci.food_item_id?.toString()) || {};
      return {
        ...ci,
        food_item_name: foodItem.name || null,
        food_item_image: foodItem.image || null,
        veg_nonveg: foodItem.veg_nonveg || null,
      };
    });

    if (
      !obj.rider_id &&
      ['packing_processing', 'ready_to_pickup'].includes(
        updateFoodOrderDto.status,
      )
    ) {
      await this.findRiderForFoodOrder(updatedOrder);
    }

    if (updateFoodOrderDto.status === 'ready_to_pickup') {
      await this.sendOrderPickupNotificationRider(updatedOrder);
    }

    if (updateFoodOrderDto.status !== 'ready_to_pickup') {
      await this.sendOrderStatusNotification(updatedOrder, obj);
    }

    return obj;
  }

  // async update(updateFoodOrderDto: UpdateFoodOrderDto) {
  //   const session = await this.foodOrderModel.db.startSession();
  //   let transactionCompleted = false;
  //   await session.startTransaction();

  //   let updatedOrder: any;
  //   let currentOrder: any;

  //   try {
  //     currentOrder = await this.foodOrderModel.findOne({
  //       _id: getObjectId(updateFoodOrderDto.food_order_id),
  //     });

  //     if (!currentOrder) {
  //       await session.abortTransaction();
  //       transactionCompleted = true;
  //       return 'ORDER_NOT_FOUND';
  //     }

  //     const allowedStatuses = ['cooking', 'packing_processing', 'declined'];
  //     if (
  //       updateFoodOrderDto.status &&
  //       !allowedStatuses.includes(updateFoodOrderDto.status)
  //     ) {
  //       await session.abortTransaction();
  //       transactionCompleted = true;
  //       return 'STATUS_CHANGE_NOT_ALLOWED';
  //     }

  //     const istOffsetMs = 5.5 * 60 * 60 * 1000;
  //     const nowUTC = new Date();
  //     const istNow = new Date(nowUTC.getTime() + istOffsetMs);

  //     if (
  //       currentOrder.status === 'waiting_for_confirmation' &&
  //       updateFoodOrderDto.status === 'cooking'
  //     ) {
  //       const creationTime = currentOrder.createdAt;
  //       const currentTime = new Date();
  //       const timeElapsedMinutes =
  //         (currentTime.getTime() - creationTime.getTime()) / (1000 * 60);

  //       if (timeElapsedMinutes > 5) {
  //         const refundAmount = currentOrder.org_pay_amt || 0;
  //         const existingTiming = currentOrder.status_timing || {};
  //         existingTiming['declined'] = istNow;
  //         existingTiming['refund_initiated'] = istNow;

  //         let refund = null;
  //         if (currentOrder.transaction_id) {
  //           const Razorpay = require('razorpay');
  //           const razorpay = new Razorpay({
  //             key_id: process.env.RAZORPAY_KEY_ID,
  //             key_secret: process.env.RAZORPAY_KEY_SECRET,
  //           });

  //           const refundTotalAmt = Math.round(currentOrder.total_amount * 100);
  //           try {
  //             refund = await razorpay.payments.refund(
  //               currentOrder.transaction_id,
  //               { amount: refundTotalAmt },
  //             );
  //             console.log(
  //               `✅ Refund success for order ${currentOrder._id}:`,
  //               refund.id,
  //             );
  //           } catch (refundErr) {
  //             console.error(
  //               `❌ Razorpay refund failed for order ${currentOrder._id}:`,
  //               refundErr?.error?.description || refundErr.message,
  //             );
  //           }
  //         }

  //         const refundLog = {
  //           amount: refundAmount,
  //           status: 'refund',
  //           date: istNow,
  //           order_id: currentOrder.order_id,
  //           invoice_no: currentOrder.invoice_no,
  //           transaction_id: currentOrder.transaction_id,
  //           transaction_type: 'Debit',
  //           payment_method: currentOrder.payment_method_id || '',
  //           refund_id: refund?.id || null,
  //         };

  //         await this.restaurantModel.updateOne(
  //           { _id: currentOrder.restaurant_id },
  //           {
  //             $push: { payment_logs: refundLog },
  //             $inc: { total_org_amt: -refundAmount },
  //           },
  //           { session },
  //         );

  //         await this.foodOrderModel.updateOne(
  //           { _id: currentOrder._id },
  //           {
  //             $set: {
  //               status: 'declined',
  //               refund_amt: refundAmount,
  //               refund_status: 'initiated',
  //               status_timing: existingTiming,
  //               razorpay_refund_id: refund?.id,
  //             },
  //           },
  //           { session },
  //         );

  //         await session.commitTransaction();
  //         transactionCompleted = true;
  //         return 'ORDER_ACCEPTANCE_TIMEOUT';
  //       }
  //     }

  //     const statusList = ['cooking', 'packing_processing', 'declined'];

  //     if (
  //       updateFoodOrderDto.status &&
  //       updateFoodOrderDto.status !== currentOrder.status &&
  //       statusList.includes(updateFoodOrderDto.status)
  //     ) {
  //       const existingTiming = currentOrder.status_timing || {
  //         waiting_for_confirmation: null,
  //         cooking: null,
  //         packing_processing: null,
  //         ready_to_pickup: null,
  //         picked: null,
  //         declined: null,
  //         completed: null,
  //         cancelled: null,
  //       };

  //       if (!existingTiming[updateFoodOrderDto.status]) {
  //         existingTiming[updateFoodOrderDto.status] = istNow;
  //       }

  //       if (updateFoodOrderDto.status === 'declined') {
  //         const refundAmount = currentOrder.org_pay_amt || 0;
  //         updateFoodOrderDto.refund_amt = currentOrder.total_amount || 0;
  //         updateFoodOrderDto.refund_status = 'initiated';
  //         existingTiming['refund_initiated'] = istNow;

  //         let refund = null;
  //         let refund_status = 'initiated';
  //         let razorpay_refund_id = null;

  //         if (currentOrder.transaction_id) {
  //           const Razorpay = require('razorpay');
  //           const razorpay = new Razorpay({
  //             key_id: process.env.RAZORPAY_KEY_ID,
  //             key_secret: process.env.RAZORPAY_KEY_SECRET,
  //           });

  //           const refundTotalAmt = Math.round(currentOrder.total_amount * 100);
  //           try {
  //             refund = await razorpay.payments.refund(
  //               currentOrder.transaction_id,
  //               { amount: refundTotalAmt },
  //             );
  //             console.log(
  //               `✅ Refund success for order ${currentOrder._id}:`,
  //               refund.id,
  //             );

  //             refund_status = 'initiated';
  //             razorpay_refund_id = refund.id;
  //             existingTiming['refund_completed'] = istNow;
  //           } catch (refundErr) {
  //             console.error(
  //               `❌ Razorpay refund failed for order ${currentOrder._id}:`,
  //               refundErr?.error?.description || refundErr.message,
  //             );
  //             refund_status = 'failed';
  //           }

  //           await this.foodOrderModel.updateOne(
  //             { _id: currentOrder._id },
  //             {
  //               $set: {
  //                 refund_status: refund_status,
  //                 razorpay_refund_id: razorpay_refund_id,
  //                 status_timing: existingTiming,
  //               },
  //             },
  //             { session },
  //           );
  //         }

  //         const refundLog = {
  //           amount: refundAmount,
  //           status: 'refund',
  //           date: istNow,
  //           order_id: currentOrder.order_id,
  //           invoice_no: currentOrder.invoice_no,
  //           transaction_id: currentOrder.transaction_id,
  //           transaction_type: 'Debit',
  //           payment_method: currentOrder.payment_method_id || '',
  //           refund_id: refund?.id || null,
  //         };

  //         await this.restaurantModel.updateOne(
  //           { _id: currentOrder.restaurant_id },
  //           {
  //             $push: { payment_logs: refundLog },
  //             $inc: { total_org_amt: -refundAmount },
  //           },
  //           { session },
  //         );
  //       }

  //       if (
  //         currentOrder.status === 'packing_processing' &&
  //         !currentOrder.rider_id
  //       ) {
  //         updatedOrder = await this.foodOrderModel
  //           .findOneAndUpdate(
  //             { _id: getObjectId(updateFoodOrderDto.food_order_id) },
  //             { $set: { ...updateFoodOrderDto } },
  //             { new: true },
  //           )
  //           .populate({ path: 'restaurant_id', model: 'Restaurant' });

  //         await this.findRiderForFoodOrder(updatedOrder);
  //         await session.commitTransaction();
  //         transactionCompleted = true;
  //         return 'RIDER_NOT_ASSIGNED';
  //       }

  //       updateFoodOrderDto.status_timing = existingTiming;
  //     }

  //     if (updateFoodOrderDto.status !== 'cooking') {
  //       delete updateFoodOrderDto.cooking_time;
  //     }

  //     updatedOrder = await this.foodOrderModel
  //       .findOneAndUpdate(
  //         { _id: getObjectId(updateFoodOrderDto.food_order_id) },
  //         { $set: { ...updateFoodOrderDto } },
  //         { new: true },
  //       )
  //       .populate({ path: 'restaurant_id', model: 'Restaurant' });

  //     await session.commitTransaction();
  //     transactionCompleted = true;
  //   } catch (err) {
  //     if (!transactionCompleted) {
  //       try {
  //         await session.abortTransaction();
  //         transactionCompleted = true;
  //       } catch (abortErr) {
  //         console.warn('Abort failed or already committed:', abortErr.message);
  //       }
  //     }
  //     console.error('Update transaction error:', err);
  //     throw new Error('Failed to update order status');
  //   } finally {
  //     session.endSession();
  //   }

  //   if (!updatedOrder) return null;

  //   const obj = updatedOrder.toObject();
  //   obj.restaurant = obj.restaurant_id;
  //   delete obj.restaurant_id;

  //   const cartItems = obj.cart_items || [];
  //   const uniqueIds = new Set<string>();
  //   for (const item of cartItems) {
  //     if (item.food_item_id) uniqueIds.add(item.food_item_id.toString());
  //   }

  //   const foodItems = await this.dishItemModel
  //     .find({ _id: { $in: Array.from(uniqueIds) } })
  //     .select('_id name image veg_nonveg')
  //     .lean();

  //   const itemMap = new Map<string, any>();
  //   foodItems.forEach((item) => {
  //     itemMap.set(item._id.toString(), item);
  //   });

  //   obj.cart_items = cartItems.map((ci: any) => {
  //     const foodItem = itemMap.get(ci.food_item_id?.toString()) || {};
  //     return {
  //       ...ci,
  //       food_item_name: foodItem.name || null,
  //       food_item_image: foodItem.image || null,
  //       veg_nonveg: foodItem.veg_nonveg || null,
  //     };
  //   });

  //   if (
  //     !obj.rider_id &&
  //     ['packing_processing', 'ready_to_pickup'].includes(
  //       updateFoodOrderDto.status,
  //     )
  //   ) {
  //     await this.findRiderForFoodOrder(updatedOrder);
  //   }

  //   if (updateFoodOrderDto.status === 'ready_to_pickup') {
  //     await this.sendOrderPickupNotificationRider(updatedOrder);
  //   }

  //   if (updateFoodOrderDto.status !== 'ready_to_pickup') {
  //     await this.sendOrderStatusNotification(updatedOrder, obj);
  //   }

  //   return obj;
  // }

  async findRiderForFoodOrder(order: any) {
    // 1. Fetch the food order with full details
    const fullOrder = await this.foodOrderModel.findById(order._id).lean();
    //  console.log(`Full Order Details:`, fullOrder);
    if (!fullOrder) throw new Error('Order not found');

    // 2. Fetch restaurant details
    const restaurant = await this.restaurantModel
      .findById(fullOrder.restaurant_id)
      .lean();

    if (
      !restaurant?.location?.coordinates ||
      !Array.isArray(restaurant.location.coordinates) ||
      (restaurant.location.coordinates as any[]).length !== 2
    ) {
      throw new Error('Invalid or missing restaurant coordinates');
    }

    // Extract coordinates from GeoJSON format: [lng, lat]
    let lng: number, lat: number;
    if (
      Array.isArray(restaurant.location.coordinates) &&
      Array.isArray(restaurant.location.coordinates) &&
      (restaurant.location.coordinates as any[]).length === 2
    ) {
      [lng, lat] = restaurant.location.coordinates as unknown as [
        number,
        number,
      ];
    } else {
      throw new Error('Invalid or missing restaurant coordinates');
    }
    const senderLocation = { lat, lng };
    // 3. Get all available riders
    const riders = await this.riderService.allRidersWithoutPagination();

    //   console.log('Available Riders:', riders.length);

    // 4. Attempt to find riders within search radius
    let searchRadius = 10; // KM
    const searchDuration = 20000; // 20 seconds
    let foundRiders = [];
    const startTime = Date.now();

    while (Date.now() - startTime < searchDuration) {
      // ✅ Use customer's delivery location (not missing geo_location)
      foundRiders = await this.findRidersWithinRadius(
        riders,
        {
          geo_location: fullOrder?.delivery_address?.geo_location || {},
        },
        searchRadius,
        fullOrder.total_amount,
      );
      if (foundRiders.length > 0) break;
      await this.delay(2000); // Wait before next attempt
    }

    // 5. Expand radius if still not found
    if (foundRiders.length === 0) {
      searchRadius = 10;
      foundRiders = await this.findRidersWithinRadius(
        riders,
        {
          geo_location: fullOrder?.delivery_address?.geo_location || {},
        },
        searchRadius,
        fullOrder.total_amount,
      );
    }

    // 6. Get online available riders for push notification
    const onlineRiders = await this.riderModel.find({
      is_online: true,
      availability_status: 'available',
      is_deleted: false,
      is_blocked: false,
      is_suspended: false,
      fcm_token: { $ne: null },
      'current_location.lat': { $ne: null },
      'current_location.lng': { $ne: null },
    });

    // console.log('Online Riders:', onlineRiders.length);

    const radiusInMeters = 10000;

    // Haversine calculation
    const haversine = (
      lat1: number,
      lon1: number,
      lat2: number,
      lon2: number,
    ): number => {
      const R = 6371000;
      const toRad = (val: number) => (val * Math.PI) / 180;
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    const nearbyRiders = onlineRiders.filter((rider) => {
      const riderLat = Number(rider.current_location.lat);
      const riderLng = Number(rider.current_location.lng);
      const senderLat = Number(senderLocation.lat);
      const senderLng = Number(senderLocation.lng);

      if (
        isNaN(riderLat) ||
        isNaN(riderLng) ||
        isNaN(senderLat) ||
        isNaN(senderLng)
      )
        return false;

      const distance = haversine(senderLat, senderLng, riderLat, riderLng);
      return distance <= radiusInMeters;
    });

    // console.log('Nearby Riders:', nearbyRiders.length);

    // 7. Notify nearby riders
    const title = '🍽️ New Food Order Request';
    const body = 'A new food order has been requested from the restaurant.';

    for (const rider of nearbyRiders) {
      const message = {
        notification: { title, body },
        token: rider.fcm_token,
        data: {
          notification_data: JSON.stringify(fullOrder),
          route: 'homeRefresh',
        },
        android: {
          priority: 'high',
          notification: {
            icon: 'ic_launcher',
            color: '#FF5733',
          },
        },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              alert: { title, body },
              'content-available': 1,
            },
          },
        },
      };

      try {
        console.log(`✅ Sending notification to rider ${rider._id}`);
        await this.firebaseRider.messaging().send(message);
      } catch (err: any) {
        console.error(
          `❌ Failed to notify rider ${rider._id}:`,
          err.message || err,
        );
        if (err.code === 'messaging/registration-token-not-registered') {
          await this.riderModel.findByIdAndUpdate(rider._id, {
            $unset: { fcm_token: '' },
          });
        }
      }
    }

    return foundRiders;
  }

  private async findRidersWithinRadius(
    riders,
    findRiderDto,
    radius,
    totalAmount,
  ) {
    const lat1 = Number(findRiderDto?.geo_location?.lat);
    const lng1 = Number(findRiderDto?.geo_location?.lng);

    if (!lat1 || !lng1) return [];

    const output = await Promise.all(
      riders.map(async (data) => {
        const lat2 = Number(data?.current_location?.lat || 0);
        const lng2 = Number(data?.current_location?.lng || 0);

        const dst = this.haversineDistance(
          lat1.toString(),
          lng1.toString(),
          lat2.toString(),
          lng2.toString(),
        );

        if (dst <= radius) {
          return {
            rider_id: data._id,
            geo_location: data.current_location || { lat: null, lng: null },
            total_amount: totalAmount,
          };
        }
      }),
    );

    return output.filter(Boolean); // Remove undefined entries
  }

  private delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  haversineDistance(
    lat1: string,
    lon1: string,
    lat2: string,
    lon2: string,
  ): number {
    const R = 6371; // Radius of the Earth in km
    const dLat = this.toRadians(Number(lat2) - Number(lat1));
    const dLon = this.toRadians(Number(lon2) - Number(lon1));
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(Number(lat1))) *
        Math.cos(this.toRadians(Number(lat2))) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  }
  toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private async sendOrderPickupNotificationRider(order: any) {
    if (!order?.rider_id) {
      console.log(
        'No rider assigned to the order. Skipping pickup notification.',
      );
      return;
    }

    const rider = await this.riderModel.findById(order.rider_id);
    if (!rider || !rider.fcm_token) {
      console.log('Rider not found or does not have an FCM token.');
      return;
    }

    const title = '🚚 Pickup Ready';
    const body = 'An order is ready for pickup from the restaurant.';

    const restaurant = order.restaurant_id ?? {}; // assuming `order.restaurant_id` has full restaurant object

    const minimalOrderData = {
      _id: order._id,
      order_type: 'food',
      status: order.status,
      total_amount: order.total_amount,
      sender_address: order.sender_address ?? '',
      receiver_address: order.delivery_address ?? null,
      restaurant: {
        _id: restaurant._id ?? null,
        name: restaurant.name ?? '',
        phone: restaurant.phone ?? '',
        address: restaurant.address ?? '',
        geo_location: restaurant.location?.coordinates ?? [],
        logo: restaurant.banner ?? '',
      },
      riderToRestaurantKm: order.riderToRestaurantKm ?? null,
      restaurantToCustomerKm: order.restaurantToCustomerKm ?? null,
      order_id: order.order_id,
      distance: order.distance_from_customer ?? null,
      createdAt: order.createdAt ?? null,
    };

    const message = {
      notification: { title, body },
      token: rider.fcm_token,
      data: {
        route: 'orderPickup',
        order_id: order._id.toString(),
        status: order.status,
        notification_data: JSON.stringify(minimalOrderData),
      },
      android: {
        priority: 'high',
        notification: {
          icon: 'ic_launcher',
          color: '#2196F3',
        },
      },
      apns: {
        headers: { 'apns-priority': '10' },
        payload: {
          aps: {
            alert: { title, body },
            sound: 'default',
            'content-available': 1,
          },
        },
      },
    };

    try {
      console.log('Firebase message to rider:', message);
      await this.firebaseRider.messaging().send(message);
      console.log(`✅ Rider notified for pickup (Order ID: ${order._id})`);
    } catch (err: any) {
      console.error(
        '❌ Failed to send pickup notification to rider:',
        err.message || err,
      );
      if (err.code === 'messaging/registration-token-not-registered') {
        await this.riderModel.findByIdAndUpdate(order.rider_id, {
          $unset: { fcm_token: '' },
        });
        console.log('🧹 Removed invalid FCM token for rider');
      }
    }
  }

  async acceptOrderByRider(body: AcceptFoodOrderDto) {
    const { food_order_id, rider_id } = body;

    const order = await this.foodOrderModel.findById(food_order_id);
    if (!order) {
      return { statusCode: 404, message: 'Order not found', status: 'error' };
    }

    if (!['packing_processing', 'ready_to_pickup'].includes(order.status)) {
      return {
        statusCode: 400,
        message: 'Order is not ready for acceptance by rider. ',
        status: 'error',
      };
    }

    if (order.rider_id) {
      return {
        statusCode: 409,
        message: 'This order has already been accepted by another rider.',
        status: 'error',
      };
    }

    if (['picked', 'completed', 'cancelled'].includes(order.status)) {
      return {
        statusCode: 409,
        message: 'Order has already been picked up or completed.',
        status: 'error',
      };
    }

    // Assign rider
    order.rider_id = rider_id;
    order.status = 'ready_to_pickup';

    if (!order.status_timing) {
      order.status_timing = {
        waiting_for_confirmation: null,
        cooking: null,
        packing_processing: null,
        ready_to_pickup: null,
        picked: null,
        declined: null,
        completed: null,
        cancelled: null,
      };
    }

    if (!order.status_timing.ready_to_pickup) {
      const istOffsetMs = 5.5 * 60 * 60 * 1000;
      order.status_timing.ready_to_pickup = new Date(Date.now() + istOffsetMs);
    }

    await order.save();

    // Fetch related entities
    const rider = await this.riderModel.findById(rider_id).lean();
    const customer = await this.customerModel
      .findById(order.customer_id)
      .lean();
    const restaurant = await this.restaurantModel
      .findById(order.restaurant_id)
      .lean();

    // 🧮 Distance Calculation
    let riderToRestaurantKm = 0;
    let restaurantToCustomerKm = 0;
    let totalDistanceKm = 0;

    const calculateHaversine = (
      lat1: number,
      lon1: number,
      lat2: number,
      lon2: number,
    ): number => {
      const R = 6371000; // Earth radius in meters
      const toRad = (val: number) => (val * Math.PI) / 180;
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    const riderLat = Number(rider?.current_location?.lat);
    const riderLng = Number(rider?.current_location?.lng);

    const restaurantCoords = Array.isArray(restaurant?.location?.coordinates)
      ? restaurant.location.coordinates
      : [];
    const restLat =
      restaurantCoords.length >= 2 && typeof restaurantCoords[1] === 'number'
        ? restaurantCoords[1]
        : null;
    const restLng =
      restaurantCoords.length >= 2 && typeof restaurantCoords[0] === 'number'
        ? restaurantCoords[0]
        : null;

    if (
      riderLat &&
      riderLng &&
      restLat !== null &&
      restLng !== null &&
      !isNaN(riderLat) &&
      !isNaN(riderLng) &&
      !isNaN(restLat) &&
      !isNaN(restLng)
    ) {
      const distance = calculateHaversine(riderLat, riderLng, restLat, restLng);
      riderToRestaurantKm = +(distance / 1000).toFixed(2);
    }

    const custGeo = order.delivery_address?.geo_location;
    if (
      custGeo &&
      !isNaN(Number(custGeo.lat)) &&
      !isNaN(Number(custGeo.lng)) &&
      restLat !== null &&
      restLng !== null
    ) {
      const distance = calculateHaversine(
        restLat,
        restLng,
        Number(custGeo.lat),
        Number(custGeo.lng),
      );
      restaurantToCustomerKm = +(distance / 1000).toFixed(2);
    }

    totalDistanceKm = +(riderToRestaurantKm + restaurantToCustomerKm).toFixed(
      2,
    );

    const response = {
      statusCode: 200,
      message: 'Order marked as completed',
      status: 'success',
      data: {
        _id: order._id,
        order_type: 'food',
        status: order.status,
        total_amount: order.total_amount,
        payment_mode: order.payment_method_id,
        delivery_instructions: order.delivery_instructions,
        parcel_otp: null,
        secure: false,
        rider_id: rider_id,
        customer_id: customer?._id ?? null,
        order_id: order.order_id,
        distance: order.distance_from_customer,
        refund_amt: order.refund_amt ?? 0,
        refund_status: order.refund_status ?? '',
        createdAt: order.createdAt ?? null,
        updatedAt: order.updatedAt ?? null,
        cartItems: order.cart_items || [],
        sender_address: {
          note: 'Restaurant Details',
          name: restaurant.name ?? '',
          phone: restaurant.phone ?? '',
          address: restaurant.address ?? '',
          geo_location: {
            lat: restLat ?? null,
            lng: restLng ?? null,
          },
        },
        receiver_address: order.delivery_address || null,

        rider: {
          _id: rider._id,
          phone: rider.phone,
          email: rider.email,
          name: rider.name,
          gender: rider.gender,
          current_location: rider.current_location,
          profile_pic: rider.profile_pic ?? '',
          vehicle_info: rider.vehicle_info,

          riderReviews: {
            review_count: rider.review_count,
            average_rating: rider.average_rating,
          },
        },

        customer: {
          _id: customer?._id ?? null,
          name: customer?.name ?? '',
          email: customer?.email ?? '',
          phone: customer?.phone ?? '',
          profile_pic: customer?.profile_pic ?? '',
        },

        restaurant: {
          _id: restaurant?._id ?? null,
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: restaurant?.location?.coordinates ?? [],
          logo: restaurant?.banner ?? '',
        },

        riderToRestaurantKm,
        restaurantToCustomerKm,
        totalRiderRestaurantCustomerKm: totalDistanceKm,

        billing_detail: {
          delivery_fee: order.delivery_fee ?? 0,
          discount: order.coupon_amount ?? 0,
          distance_fee: order.distance_from_customer ?? 0,
          gst_fee: order.tax_amount ?? 0,
          platform_fee: order.packing_fee ?? 0,
          item_sub_total_amount: order.item_sub_total_amount ?? 0,
          after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
          total_amount: order.total_amount ?? 0,
          coupon_code: order.coupon_code ?? '',
          coupon_amount: order.coupon_amount ?? 0,
          restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
          payment_method_id: order.payment_method_id ?? '',
          transaction_id: order.transaction_id ?? '',
          payment_status: order.payment_status ?? '',
          invoice_no: order.invoice_no ?? '',
          tax_amount: order.tax_amount ?? '',
        },
      },
    };

    // ✅ Send full orderData in notification
    await this.sendOrderStatusNotification(order, response.data);
    // send notification on vendor side
    await this.sendVendorRiderAssignNotification(
      restaurant.vendor_id?.toString(),
      order,
      rider,
      restaurant,
      customer,
    );

    return response;
  }

  private async sendVendorRiderAssignNotification(
    vendorId: string,
    order: any,
    rider: any,
    restaurant: any,
    customer: any,
  ) {
    // Step 1: Get all device tokens for the restaurant team
    const tokens = await this.deviceTokenModel.find({
      restaurant_id: restaurant?._id,
      fcm_token: { $ne: null },
    });

    if (!tokens || tokens.length === 0) {
      console.log(
        `⚠️ No FCM tokens found for team members of vendor ${vendorId} and restaurant ${restaurant?._id}`,
      );
      return;
    }

    // Step 2: Prepare notification data
    const notificationData = {
      _id: order._id?.toString() || '',
      order_id: order.order_id?.toString() || '',
      status: order.status?.toString() || '',
      rider_name: rider?.name?.toString() || '',
      rider_phone: rider?.phone?.toString() || '',
      restaurant_name: restaurant?.name?.toString() || '',
      restaurant_id: restaurant?._id?.toString() || '',
      customer_name: customer?.name?.toString() || '',
      order_type: 'food',
    };

    // Step 3: Send to all tokens in parallel
    const sendPromises = tokens.map((tokenDoc) => {
      const token = tokenDoc.fcm_token;

      const title = '🚚 Rider Assigned to Order';
      const body = `Order #${order.order_id} is now assigned to rider ${rider?.name || 'N/A'}.`;

      const message = {
        token,
        notification: {
          title,
          body,
        },
        data: {
          notification_data: JSON.stringify(notificationData),
          route: 'foodOrderRiderAssign',
        },
        android: {
          priority: 'high',
          notification: {
            icon: 'ic_launcher',
            color: '#FF5733',
          },
        },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              alert: { title, body },
              'content-available': 1,
            },
          },
        },
      };

      return this.firebaseVendor
        .messaging()
        .send(message)
        .then((response) => {
          console.log(
            `✅ Rider assign notification sent to token: ${token}`,
            response,
          );
        })
        .catch((err) => {
          console.error(
            `❌ Error sending notification to token: ${token}`,
            err.message,
          );
        });
    });

    await Promise.all(sendPromises);
  }

  async pickedOrderByRider(body: AcceptFoodOrderDto) {
    const { food_order_id, rider_id } = body;

    const order = await this.foodOrderModel.findById(food_order_id);
    if (!order) {
      return {
        statusCode: 404,
        message: 'Order not found',
        status: 'error',
      };
    }

    if (!order.rider_id || order.rider_id.toString() !== rider_id) {
      return {
        statusCode: 403,
        message: 'You are not assigned to this order',
        status: 'error',
      };
    }

    // if (order.status !== 'ready_to_pickup') {
    //   return {
    //     statusCode: 400,
    //     message: 'Order is not ready to be picked',
    //     status: 'error',
    //   };
    // }

    order.status = 'picked';

    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const nowUTC = new Date();
    const istNow = new Date(nowUTC.getTime() + istOffsetMs);

    if (!order.status_timing) {
      order.status_timing = {
        waiting_for_confirmation: null,
        cooking: null,
        packing_processing: null,
        ready_to_pickup: null,
        picked: null,
        declined: null,
        completed: null,
        cancelled: null,
      };
    }

    if (!order.status_timing.picked) {
      order.status_timing.picked = istNow;
    }

    await order.save();

    // ✅ Fetch related entities
    const rider = await this.riderModel.findById(rider_id).lean();
    const customer = await this.customerModel
      .findById(order.customer_id)
      .lean();
    const restaurant = await this.restaurantModel
      .findById(order.restaurant_id)
      .lean();

    // ✅ Distance calculation
    let riderToRestaurantKm = 0;
    let restaurantToCustomerKm = 0;
    let totalDistanceKm = 0;

    const calculateHaversine = (
      lat1: number,
      lon1: number,
      lat2: number,
      lon2: number,
    ): number => {
      const R = 6371000;
      const toRad = (val: number) => (val * Math.PI) / 180;
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    const riderLat = Number(rider?.current_location?.lat);
    const riderLng = Number(rider?.current_location?.lng);

    const restaurantCoords = Array.isArray(restaurant?.location?.coordinates)
      ? restaurant.location.coordinates
      : [];
    const restLat =
      restaurantCoords.length >= 2 && typeof restaurantCoords[1] === 'number'
        ? restaurantCoords[1]
        : null;
    const restLng =
      restaurantCoords.length >= 2 && typeof restaurantCoords[0] === 'number'
        ? restaurantCoords[0]
        : null;

    if (
      riderLat &&
      riderLng &&
      restLat !== null &&
      restLng !== null &&
      !isNaN(riderLat) &&
      !isNaN(riderLng) &&
      !isNaN(restLat) &&
      !isNaN(restLng)
    ) {
      riderToRestaurantKm = +(
        calculateHaversine(riderLat, riderLng, restLat, restLng) / 1000
      ).toFixed(2);
    }

    const custGeo = order.delivery_address?.geo_location;
    if (
      custGeo &&
      !isNaN(Number(custGeo.lat)) &&
      !isNaN(Number(custGeo.lng)) &&
      restLat !== null &&
      restLng !== null
    ) {
      restaurantToCustomerKm = +(
        calculateHaversine(
          restLat,
          restLng,
          Number(custGeo.lat),
          Number(custGeo.lng),
        ) / 1000
      ).toFixed(2);
    }

    totalDistanceKm = +(riderToRestaurantKm + restaurantToCustomerKm).toFixed(
      2,
    );

    const response = {
      statusCode: 200,
      message: 'Order marked as completed',
      status: 'success',
      data: {
        _id: order._id,
        order_type: 'food',
        status: order.status,
        total_amount: order.total_amount,
        payment_mode: order.payment_method_id,
        delivery_instructions: order.delivery_instructions,
        parcel_otp: null,
        secure: false,
        rider_id: rider_id,
        customer_id: customer?._id ?? null,
        refund_amt: order.refund_amt ?? 0,
        refund_status: order.refund_status ?? '',
        distance: order.distance_from_customer,
        order_id: order.order_id,
        createdAt: order.createdAt ?? null,
        updatedAt: order.updatedAt ?? null,
        cartItems: order.cart_items || [],
        sender_address: {
          note: 'Restaurant Details',
          name: restaurant.name ?? '',
          phone: restaurant.phone ?? '',
          address: restaurant.address ?? '',
          geo_location: {
            lat: restLat ?? null,
            lng: restLng ?? null,
          },
        },
        receiver_address: order.delivery_address || null,

        rider: {
          _id: rider._id,
          phone: rider.phone,
          email: rider.email,
          name: rider.name,
          gender: rider.gender,
          current_location: rider.current_location,
          profile_pic: rider.profile_pic ?? '',
          vehicle_info: rider.vehicle_info,
          riderReviews: {
            review_count: rider.review_count,
            average_rating: rider.average_rating,
          },
        },

        customer: {
          _id: customer?._id ?? null,
          name: customer?.name ?? '',
          email: customer?.email ?? '',
          phone: customer?.phone ?? '',
          profile_pic: customer?.profile_pic ?? '',
        },

        restaurant: {
          _id: restaurant?._id ?? null,
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: restaurant?.location?.coordinates ?? [],
          logo: restaurant?.banner ?? '',
        },

        riderToRestaurantKm,
        restaurantToCustomerKm,
        totalRiderRestaurantCustomerKm: totalDistanceKm,

        billing_detail: {
          delivery_fee: order.delivery_fee ?? 0,
          discount: order.coupon_amount ?? 0,
          distance_fee: order.distance_from_customer ?? 0,
          gst_fee: order.tax_amount ?? 0,
          platform_fee: order.packing_fee ?? 0,
          item_sub_total_amount: order.item_sub_total_amount ?? 0,
          after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
          total_amount: order.total_amount ?? 0,
          coupon_code: order.coupon_code ?? '',
          coupon_amount: order.coupon_amount ?? 0,
          restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
          payment_method_id: order.payment_method_id ?? '',
          transaction_id: order.transaction_id ?? '',
          payment_status: order.payment_status ?? '',
          invoice_no: order.invoice_no ?? '',
          tax_amount: order.tax_amount ?? '',
        },
      },
    };

    // ✅ Notify vendor
    await this.sendVendorRiderPickedFoodOrderNotification(
      restaurant.vendor_id?.toString(),
      order,
      rider,
      restaurant,
      customer,
    );
    // ✅ Send full orderData in notification
    await this.sendOrderStatusNotification(order, response.data);

    return response;
  }

  private async sendVendorRiderPickedFoodOrderNotification(
    vendorId: string,
    order: any,
    rider: any,
    restaurant: any,
    customer: any,
  ) {
    // Step 1: Get all device tokens for the restaurant team
    const tokens = await this.deviceTokenModel.find({
      restaurant_id: restaurant?._id,
      fcm_token: { $ne: null },
    });

    if (!tokens || tokens.length === 0) {
      console.log(
        `⚠️ No FCM tokens found for team members of vendor ${vendorId} and restaurant ${restaurant?._id}`,
      );
      return;
    }

    // Step 2: Prepare notification data
    const notificationData = {
      _id: order._id?.toString() || '',
      order_id: order.order_id?.toString() || '',
      status: order.status?.toString() || '',
      rider_name: rider?.name?.toString() || '',
      rider_phone: rider?.phone?.toString() || '',
      restaurant_name: restaurant?.restaurant_name?.toString() || '',
      restaurant_id: restaurant?._id?.toString() || '',
      customer_name: customer?.name?.toString() || '',
      order_type: 'food',
    };

    // Step 3: Send notifications to all tokens in parallel
    const sendPromises = tokens.map((tokenDoc) => {
      const token = tokenDoc.fcm_token;

      const title = '🚴‍♂️ Order Picked Up by Rider';
      const body = `Order #${order.order_id} has been picked up by ${rider?.name || 'the rider'}.`;

      const message = {
        token,
        notification: {
          title,
          body,
        },
        data: {
          notification_data: JSON.stringify(notificationData),
          route: 'foodOrderPickedByRider',
        },
        android: {
          priority: 'high',
          notification: {
            icon: 'ic_launcher',
            color: '#FF5733',
          },
        },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              alert: { title, body },
              'content-available': 1,
            },
          },
        },
      };

      return this.firebaseVendor
        .messaging()
        .send(message)
        .then((response) => {
          console.log(
            `✅ Rider pickup notification sent to token: ${token}`,
            response,
          );
        })
        .catch((err) => {
          console.error(
            `❌ Error sending pickup notification to token: ${token}`,
            err.message,
          );
        });
    });

    await Promise.all(sendPromises);
  }

  async completeOrderByRider(body: AcceptFoodOrderDto) {
    const { food_order_id, rider_id } = body;

    const order = await this.foodOrderModel.findById(food_order_id);
    if (!order) {
      return { statusCode: 404, message: 'Order not found', status: 'error' };
    }

    if (order.status !== 'picked') {
      return {
        statusCode: 400,
        message: 'Order is not in picked state',
        status: 'error',
      };
    }

    if (!order.rider_id || order.rider_id.toString() !== rider_id) {
      return {
        statusCode: 403,
        message: 'You are not authorized to complete this order',
        status: 'error',
      };
    }

    order.status = 'completed';

    if (!order.status_timing) {
      order.status_timing = {
        waiting_for_confirmation: null,
        cooking: null,
        packing_processing: null,
        ready_to_pickup: null,
        picked: null,
        declined: null,
        completed: null,
        cancelled: null,
      };
    }

    if (!order.status_timing.completed) {
      const istOffsetMs = 5.5 * 60 * 60 * 1000;
      order.status_timing.completed = new Date(Date.now() + istOffsetMs);
    }

    await order.save();

    // 💰 New code add here - update rider wallet with delivery fee
    // const deliveryFee = order.delivery_fee ?? 0;

    // const wallet = await this.walletModel.findOne({ created_by: rider_id });

    // if (wallet) {
    //   const today = new Date().toISOString().slice(0, 10); // format YYYY-MM-DD
    //   const lastUpdatedDay = wallet.last_updated?.toISOString().slice(0, 10);

    //   // If the wallet was updated today, add to today's earnings, otherwise reset it
    //   if (today === lastUpdatedDay) {
    //     wallet.total_earnings_today += deliveryFee;
    //   } else {
    //     wallet.total_earnings_today = deliveryFee;
    //   }

    //   wallet.total_earnings += deliveryFee;
    //   wallet.balance += deliveryFee;
    //   wallet.food_order_earnings += deliveryFee;
    //   wallet.last_updated = new Date();

    //   // Optional: Add to earning_transaction_history
    //   wallet.earning_transaction_history.push({
    //     amount: deliveryFee,
    //     user_type: 'rider',
    //     payment_id: null,
    //     order_id: order._id.toString(),
    //     type: 'food-order-credit',
    //     status: 'success',
    //     reason: `Food delivery fee for order ${order._id}`,
    //     created_at: new Date(),
    //   });

    //   await wallet.save();
    // }
    // 💰 New code end here

    // Fetch related entities
    const rider = await this.riderModel.findById(rider_id).lean();
    const customer = await this.customerModel
      .findById(order.customer_id)
      .lean();
    const restaurant = await this.restaurantModel
      .findById(order.restaurant_id)
      .lean();

    // Distance calculation
    let riderToRestaurantKm = 0;
    let restaurantToCustomerKm = 0;
    let totalDistanceKm = 0;

    const calculateHaversine = (
      lat1: number,
      lon1: number,
      lat2: number,
      lon2: number,
    ): number => {
      const R = 6371000;
      const toRad = (val: number) => (val * Math.PI) / 180;
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    const riderLat = Number(rider?.current_location?.lat);
    const riderLng = Number(rider?.current_location?.lng);

    const restaurantCoords = Array.isArray(restaurant?.location?.coordinates)
      ? restaurant.location.coordinates
      : [];
    const restLat =
      restaurantCoords.length >= 2 && typeof restaurantCoords[1] === 'number'
        ? restaurantCoords[1]
        : null;
    const restLng =
      restaurantCoords.length >= 2 && typeof restaurantCoords[0] === 'number'
        ? restaurantCoords[0]
        : null;

    if (
      riderLat &&
      riderLng &&
      restLat !== null &&
      restLng !== null &&
      !isNaN(riderLat) &&
      !isNaN(riderLng) &&
      !isNaN(restLat) &&
      !isNaN(restLng)
    ) {
      riderToRestaurantKm = +(
        calculateHaversine(riderLat, riderLng, restLat, restLng) / 1000
      ).toFixed(2);
    }

    const custGeo = order.delivery_address?.geo_location;
    if (
      custGeo &&
      !isNaN(Number(custGeo.lat)) &&
      !isNaN(Number(custGeo.lng)) &&
      restLat !== null &&
      restLng !== null
    ) {
      restaurantToCustomerKm = +(
        calculateHaversine(
          restLat,
          restLng,
          Number(custGeo.lat),
          Number(custGeo.lng),
        ) / 1000
      ).toFixed(2);
    }

    totalDistanceKm = +(riderToRestaurantKm + restaurantToCustomerKm).toFixed(
      2,
    );

    // Final response
    const response = {
      statusCode: 200,
      message: 'Order marked as completed',
      status: 'success',
      data: {
        _id: order._id,
        order_type: 'food',
        status: order.status,
        total_amount: order.total_amount,
        payment_mode: order.payment_method_id,
        parcel_otp: null,
        secure: false,
        rider_id: rider_id,
        refund_amt: order.refund_amt ?? 0,
        refund_status: order.refund_status ?? '',
        customer_id: customer?._id ?? null,
        sender_address: {
          note: 'Restaurant Details',
          name: restaurant.name ?? '',
          phone: restaurant.phone ?? '',
          address: restaurant.address ?? '',
          geo_location: {
            lat: restLat ?? null,
            lng: restLng ?? null,
          },
        },
        receiver_address: order.delivery_address || null,

        rider: {
          _id: rider._id,
          phone: rider.phone,
          email: rider.email,
          name: rider.name,
          gender: rider.gender,
          current_location: rider.current_location,
          profile_pic: rider.profile_pic ?? '',
          vehicle_info: rider.vehicle_info,
          riderReviews: {
            review_count: rider.review_count,
            average_rating: rider.average_rating,
          },
        },

        customer: {
          _id: customer?._id ?? null,
          name: customer?.name ?? '',
          email: customer?.email ?? '',
          phone: customer?.phone ?? '',
          profile_pic: customer?.profile_pic ?? '',
        },

        restaurant: {
          _id: restaurant?._id ?? null,
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: restaurant?.location?.coordinates ?? [],
          logo: restaurant?.banner ?? '',
        },

        riderToRestaurantKm,
        restaurantToCustomerKm,
        totalRiderRestaurantCustomerKm: totalDistanceKm,

        billing_detail: {
          delivery_fee: order.delivery_fee ?? 0,
          discount: order.coupon_amount ?? 0,
          distance_fee: order.distance_from_customer ?? 0,
          gst_fee: order.tax_amount ?? 0,
          platform_fee: order.packing_fee ?? 0,
          item_sub_total_amount: order.item_sub_total_amount ?? 0,
          after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
          total_amount: order.total_amount ?? 0,
          coupon_code: order.coupon_code ?? '',
          coupon_amount: order.coupon_amount ?? 0,
          restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
          payment_method_id: order.payment_method_id ?? '',
          transaction_id: order.transaction_id ?? '',
          payment_status: order.payment_status ?? '',
          invoice_no: order.invoice_no ?? '',
          tax_amount: order.tax_amount ?? '',
        },
      },
    };

    // ✅ Send full orderData in notification
    await this.sendOrderStatusNotification(order, response.data);

    return response;
  }

  private getCustomerRouteByOrderStatus(status: string): string {
    switch (status) {
      case 'cooking':
        return 'foodOrderCooking';
      case 'packing_processing':
        return 'foodOrderPacking';
      case 'ready_to_pickup':
        return 'foodOrderReadyToPickup';
      case 'picked':
        return 'foodOrderPicked';
      case 'completed':
        return 'foodOrderCompleted';
      case 'declined':
        return 'foodOrderDeclined';
      default:
        return 'foodOrderStatusUpdate';
    }
  }

  private async sendOrderStatusNotification(order: any, orderData: any) {
    const title = '📦 Order Update';
    const body = `Your order is now ${order.status.replace(/_/g, ' ')}`;

    let message = null;

    try {
      const customer = await this.customerModel.findById(order.customer_id);
      if (!customer?.fcm_token) return;

      // 👇 Minimal data to avoid exceeding 4KB
      const restaurant = await this.restaurantModel
        .findById(order.restaurant_id)
        .lean();

      const restaurantCoords = Array.isArray(restaurant?.location?.coordinates)
        ? restaurant.location.coordinates
        : [];
      const restLat =
        restaurantCoords.length >= 2 && typeof restaurantCoords[1] === 'number'
          ? restaurantCoords[1]
          : null;
      const restLng =
        restaurantCoords.length >= 2 && typeof restaurantCoords[0] === 'number'
          ? restaurantCoords[0]
          : null;

      // 🔽  Get rider details if assigned
      let riderInfo: any = null;
      if (order.rider_id) {
        const rider = await this.riderModel.findById(order.rider_id).lean();
        if (rider) {
          riderInfo = {
            _id: rider._id?.toString() ?? null,
            name: rider.name ?? '',
            phone: rider.phone ?? '',
            current_location: {
              lat: rider.current_location?.lat ?? null,
              lng: rider.current_location?.lng ?? null,
            },
          };
        }
      }
      // 🔼  Rider details added

      const getOrder = await this.foodOrderModel.findById(orderData._id);

      const minimalOrderData = {
        _id: getOrder._id,
        order_type: 'food',
        status: getOrder.status,
        total_amount: getOrder.total_amount,
        sender_address: {
          note: 'Restaurant Details',
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: {
            lat: restLat ?? null,
            lng: restLng ?? null,
          },
        },
        receiver_address: getOrder.delivery_address || null,
        restaurant: {
          _id: restaurant?._id ?? null,
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: restaurant?.location?.coordinates ?? [],
          logo: restaurant?.banner ?? '',
        },
        riderToRestaurantKm: orderData.riderToRestaurantKm ?? null,
        restaurantToCustomerKm: orderData.restaurantToCustomerKm ?? null,
        order_id: getOrder.order_id,
        createdAt: getOrder.createdAt ?? null,
        distance: getOrder.distance_from_customer ?? null,
        rider: riderInfo,

        // ✅ Added customer info
        customer: {
          _id: customer?._id ?? null,
          name: customer?.name ?? '',
          email: customer?.email ?? '',
          phone: customer?.phone ?? '',
          profile_pic: customer?.profile_pic ?? '',
        },
      };
      const route = this.getCustomerRouteByOrderStatus(order.status || '');

      message = {
        notification: { title, body },
        token: customer.fcm_token,
        data: {
          route: route,
          order_id: order._id.toString(),
          status: order.status,
          notification_data: JSON.stringify(minimalOrderData), // ✅ full data
        },
        android: {
          priority: 'high',
          notification: {
            icon: 'ic_launcher',
            color: '#2196F3',
          },
        },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              alert: { title, body },
              sound: 'default',
              'content-available': 1,
            },
          },
        },
      };
    } catch (err) {
      console.error('❌ Failed to build notification payload:', err);
      return;
    }

    // 🔔 Send the notification
    try {
      console.log('nofty message', message);
      await this.firebaseCustomer.messaging().send(message);
      console.log(`✅ Notification sent`);
    } catch (err) {
      console.error(
        `❌ Notification error for order ${order._id}:`,
        err.message || err,
      );

      if (err.code === 'messaging/registration-token-not-registered') {
        console.log(`🧹 Removed invalid FCM token for customer`);
      }
    }
  }

  async cancelOrderByRider(body: AcceptFoodOrderDto) {
    const { food_order_id, rider_id } = body;

    const order = await this.foodOrderModel.findById(food_order_id);
    if (!order) {
      return {
        statusCode: 404,
        status: 'error',
        message: 'Order not found',
        data: null,
      };
    }

    // ✅ Only allow rider to decline if status is valid
    const cancellableStatuses = ['packing_processing', 'ready_to_pickup'];
    if (!cancellableStatuses.includes(order.status)) {
      return {
        statusCode: 400,
        status: 'error',
        message: 'This order cannot be cancelled at the current stage.',
        data: null,
      };
    }

    // ✅ Emit tracking removal
    this.location.server.emit('remove-tracking-id', {
      user_id: rider_id,
      order_id: order._id,
    });

    // ✅ Ensure rejected_by_riders array exists
    if (!Array.isArray(order.rejected_by_riders)) {
      order.rejected_by_riders = [];
    }

    // ✅ Add rider to rejection list if not already present
    if (!order.rejected_by_riders.includes(rider_id)) {
      order.rejected_by_riders.push(rider_id);
    }

    await order.save();

    return {
      success: true,
      message: 'Order has been cancelled successfully.',
    };
  }

  async cancelFoodOrderByRider(body: AcceptFoodOrderDto) {
    const { food_order_id, rider_id, cancel_reason_by_rider } = body;

    const order = await this.foodOrderModel.findById(food_order_id);
    if (!order) {
      return {
        statusCode: 404,
        status: 'error',
        message: 'Order not found',
      };
    }

    if (order.rider_id?.toString() !== rider_id) {
      return {
        statusCode: 400,
        status: 'error',
        message: 'You are not the rider assigned to this order.',
      };
    }

    const cancellableStatuses = ['packing_processing', 'ready_to_pickup'];
    if (!cancellableStatuses.includes(order.status)) {
      return {
        statusCode: 400,
        status: 'error',
        message: 'This order cannot be cancelled at the current stage.',
      };
    }

    this.location.server.emit('remove-tracking-id', {
      user_id: rider_id,
      order_id: order._id,
    });

    if (!Array.isArray(order.rejected_by_riders)) {
      order.rejected_by_riders = [];
    }

    if (!order.rejected_by_riders.includes(rider_id)) {
      order.rejected_by_riders.push(rider_id);
    }
    order.cancel_reason_by_rider = cancel_reason_by_rider || null;
    order.rider_id = null;
    order.status = 'packing_processing';
    await order.save();

    const updatedOrder = await this.foodOrderModel
      .findById(food_order_id)
      .populate('restaurant_id')
      .populate('customer_id');

    const restaurant = await this.restaurantModel.findById(
      updatedOrder.restaurant_id,
    );
    const customer = await this.customerModel.findById(
      updatedOrder.customer_id,
    );

    const restaurantCoords = Array.isArray(restaurant?.location?.coordinates)
      ? restaurant.location.coordinates
      : [];
    const restLat =
      restaurantCoords.length >= 2 && typeof restaurantCoords[1] === 'number'
        ? restaurantCoords[1]
        : null;
    const restLng =
      restaurantCoords.length >= 2 && typeof restaurantCoords[0] === 'number'
        ? restaurantCoords[0]
        : null;

    const minimalOrderData = {
      _id: updatedOrder._id,
      order_type: 'food',
      status: updatedOrder.status,
      total_amount: updatedOrder.total_amount,
      sender_address: {
        note: 'Restaurant Details',
        name: restaurant?.name ?? '',
        phone: restaurant?.phone ?? '',
        address: restaurant?.address ?? '',
        geo_location: {
          lat: restLat,
          lng: restLng,
        },
      },
      receiver_address: updatedOrder.delivery_address || null,
      restaurant: {
        _id: restaurant?._id ?? null,
        name: restaurant?.name ?? '',
        phone: restaurant?.phone ?? '',
        address: restaurant?.address ?? '',
        geo_location: restaurant?.location?.coordinates ?? [],
        logo: restaurant?.banner ?? '',
      },
      order_id: updatedOrder.order_id,
      createdAt: updatedOrder.createdAt ?? null,
      distance: updatedOrder.distance_from_customer ?? null,
      rider: null,
      customer: {
        _id: customer?._id ?? null,
        name: customer?.name ?? '',
        email: customer?.email ?? '',
        phone: customer?.phone ?? '',
        profile_pic: customer?.profile_pic ?? '',
      },
    };

    // 🔔 Notify customer
    if (customer?.fcm_token) {
      const title = '🚨 Rider Reassignment in Progress';
      const body =
        'The assigned rider couldn’t complete your delivery. We’re quickly assigning a new one.';
      const messagePayload = {
        notification: {
          title,
          body,
        },
        token: customer.fcm_token,
        data: {
          route: 'riderCancelFoodOrder',
          order_id: updatedOrder._id.toString(),
          status: updatedOrder.status,
          notification_data: JSON.stringify(minimalOrderData),
        },
        android: {
          priority: 'high',
          notification: {
            icon: 'ic_launcher',
            color: '#FF5733',
          },
        },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              alert: { title, body },
              sound: 'default', // 🔔 ensures iOS plays sound
              'content-available': 1,
            },
          },
        },
      };

      //  console.log('📦 Sending customer notification payload:', messagePayload);

      try {
        const response = await this.firebaseCustomer
          .messaging()
          .send(messagePayload);
        console.log(`✅ Customer notification sent`, response);
      } catch (err) {
        console.error(
          `❌ Error sending customer notification:`,
          err?.message || err,
        );
      }
    }

    // 🔔 Notify vendor devices
    const tokens = await this.deviceTokenModel.find({
      restaurant_id: restaurant?._id,
      fcm_token: { $ne: null },
    });

    const notificationData = {
      _id: updatedOrder._id?.toString() || '',
      order_id: updatedOrder.order_id?.toString() || '',
      invoice_no: updatedOrder.invoice_no?.toString() || '',
      total_amount: updatedOrder.total_amount?.toString() || '',
      payment_status: updatedOrder.payment_status?.toString() || '',
      customer_name: customer?.name?.toString() || '',
      customer_phone: customer?.phone?.toString() || '',
      restaurant_name: restaurant?.name?.toString() || '',
      restaurant_location: restaurant?.address?.toString() || '',
      restaurant_id: restaurant?._id?.toString() || '',
    };

    const sendPromises = tokens.map(async (tokenDoc) => {
      const token = tokenDoc.fcm_token;

      const title = '❌ Rider Cancelled the Delivery';
      const body = `Order #${updatedOrder.order_id} will be reassigned to another rider.`;

      const message = {
        token,
        notification: {
          title,
          body,
        },
        data: {
          route: 'riderCancelFoodOrder',
          notification_data: JSON.stringify(notificationData),
        },
        android: {
          priority: 'high',
          notification: {
            icon: 'ic_launcher',
            color: '#FF5733',
          },
        },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              alert: { title, body },
              sound: 'default', // 🔔 ensures iOS plays sound
              'content-available': 1,
            },
          },
        },
      };

      try {
        const response = await this.firebaseVendor.messaging().send(message);
        console.log(`✅ Vendor notified: ${token}`, response);
      } catch (err) {
        console.error(`❌ Vendor FCM error: ${token}`, err);

        const errorCode = err?.errorInfo?.code;

        if (
          errorCode === 'messaging/invalid-argument' ||
          errorCode === 'messaging/registration-token-not-registered'
        ) {
          await this.deviceTokenModel.deleteOne({ fcm_token: token });
          console.log(`🗑️ Removed expired/invalid vendor token: ${token}`);
        }
      }
    });

    await Promise.all(sendPromises);

    // ✅ Reassign rider
    await this.findRiderForFoodOrder(updatedOrder);

    return {
      statusCode: 200,
      status: 'success',
      message: 'Order cancelled by rider and notifications sent successfully.',
    };
  }

  async getOrdersByRestaurantStatus(
    restaurant_id: string,
    status: string,
  ): Promise<any[]> {
    const allowedStatuses = [
      'cooking',
      'packing_processing',
      'ready_to_pickup',
    ];

    const query: any = {
      restaurant_id: getObjectId(restaurant_id),
    };

    if (status && status.toLowerCase() !== 'all') {
      if (!allowedStatuses.includes(status)) {
        return []; // or throw error
      }
      query.status = status;
    } else {
      query.status = { $in: allowedStatuses };
    }

    // Fetch orders
    const orders = await this.foodOrderModel
      .find(query)
      .populate({
        path: 'restaurant_id',
        model: 'Restaurant',
      })
      .sort({ createdAt: -1 });

    if (!orders || orders.length === 0) return [];

    // Collect unique food_item_ids
    const allFoodItemIds = new Set<string>();
    orders.forEach((order) => {
      const cartItems = order.cart_items || [];
      cartItems.forEach((ci: any) => {
        if (ci.food_item_id) {
          allFoodItemIds.add(ci.food_item_id.toString());
        }
      });
    });

    // Fetch food item details
    const foodItems = await this.dishItemModel
      .find({ _id: { $in: Array.from(allFoodItemIds) } })
      .select('_id name image veg_nonveg')
      .lean();

    const foodItemMap = new Map<string, any>();
    foodItems.forEach((item) => {
      foodItemMap.set(item._id.toString(), item);
    });

    // Enrich orders
    return orders.map((order) => {
      const obj = order.toObject() as any;

      // Rename restaurant_id → restaurant
      obj.restaurant = obj.restaurant_id;
      delete obj.restaurant_id;

      // Enrich cart items
      obj.cart_items = (obj.cart_items || []).map((ci: any) => {
        const foodItem = foodItemMap.get(ci.food_item_id?.toString()) || {};
        return {
          ...ci,
          food_item_name: foodItem.name || null,
          food_item_image: foodItem.image || null,
          veg_nonveg: foodItem.veg_nonveg || null,
        };
      });

      // Add billing_detail
      obj.billing_detail = {
        delivery_fee: order.delivery_fee ?? 0,
        discount: order.coupon_amount ?? 0,
        distance_fee: order.distance_from_customer ?? 0,
        gst_fee: order.tax_amount ?? 0,
        platform_fee: order.packing_fee ?? 0,
        item_sub_total_amount: order.item_sub_total_amount ?? 0,
        after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
        total_amount: order.total_amount ?? 0,
        coupon_code: order.coupon_code ?? '',
        coupon_amount: order.coupon_amount ?? 0,
        restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
        payment_method_id: order.payment_method_id ?? '',
        transaction_id: order.transaction_id ?? '',
        payment_status: order.payment_status ?? '',
        invoice_no: order.invoice_no ?? '',
        tax_amount: order.tax_amount ?? '',
      };

      return obj;
    });
  }

  async deleteorder(id: string): Promise<any> {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();
    try {
      const order = await this.foodOrderModel
        .findOne({ _id: getObjectId(id) })
        .session(session);
      if (!order) {
        await session.abortTransaction();
        session.endSession();
        return {
          statusCode: 404,
          status: 'error',
          message: 'Food order not found',
        };
      }

      const result = await this.foodOrderModel
        .deleteOne({ _id: getObjectId(id) })
        .session(session);

      await session.commitTransaction();
      session.endSession();

      return result;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      console.error('Error deleting food order:', err);
      throw new Error('Failed to delete food order');
    }
  }

  async RepeatOrderList(customer_id: string, lat: number, lng: number) {
    const session = await this.foodOrderModel.db.startSession();
    session.startTransaction();

    try {
      const maxDistanceInMeters = 10000;

      // Step 1: Get nearby restaurants with distance
      const nearbyRestaurants = await this.foodOrderModel.db
        .collection('restaurants')
        .aggregate([
          {
            $geoNear: {
              near: {
                type: 'Point',
                coordinates: [
                  parseFloat(lng.toString()),
                  parseFloat(lat.toString()),
                ],
              },
              distanceField: 'distance',
              maxDistance: maxDistanceInMeters,
              spherical: true,
            },
          },
          { $match: { is_online: true } },
          {
            $project: {
              _id: 1,
              distanceInKm: { $divide: ['$distance', 1000] },
            },
          },
        ])
        .toArray();

      const nearbyRestaurantIds = nearbyRestaurants.map((r) => r._id);
      const distanceMap = Object.fromEntries(
        nearbyRestaurants.map((r) => [r._id.toString(), r.distanceInKm]),
      );

      if (nearbyRestaurantIds.length === 0) {
        await session.commitTransaction();
        session.endSession();
        return [];
      }

      // Step 2: Aggregate repeated orders
      const result = await this.foodOrderModel.aggregate([
        {
          $match: {
            customer_id: getObjectId(customer_id),
            restaurant_id: { $in: nearbyRestaurantIds },
          },
        },
        {
          $unwind: '$cart_items',
        },
        {
          $group: {
            _id: {
              restaurant_id: '$restaurant_id',
              food_item_id: '$cart_items.food_item_id',
            },
            totalOrderCount: { $sum: 1 },
            latestOrderTime: { $max: '$created_at' },
          },
        },
        {
          $match: {
            totalOrderCount: { $gt: 1 },
          },
        },
        {
          $group: {
            _id: '$_id.restaurant_id',
            items: {
              $push: {
                food_item_id: '$_id.food_item_id',
                totalOrderCount: '$totalOrderCount',
                latestOrderTime: '$latestOrderTime',
              },
            },
          },
        },
        {
          $lookup: {
            from: 'restaurants',
            localField: '_id',
            foreignField: '_id',
            as: 'restaurant',
          },
        },
        { $unwind: '$restaurant' },

        // Check if customer liked the restaurant
        {
          $lookup: {
            from: 'customer-like-restaurant',
            let: {
              restaurant_id: '$_id',
              customer_id: getObjectId(customer_id),
            },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$customer_id', '$$customer_id'] },
                      { $eq: ['$restaurant_id', '$$restaurant_id'] },
                    ],
                  },
                },
              },
            ],
            as: 'likedRestaurant',
          },
        },
        {
          $addFields: {
            'restaurant.likedRestaurant': {
              $cond: [{ $gt: [{ $size: '$likedRestaurant' }, 0] }, true, false],
            },
          },
        },

        // Lookup dish item details
        {
          $unwind: '$items',
        },
        {
          $lookup: {
            from: 'dish-item',
            localField: 'items.food_item_id',
            foreignField: '_id',
            as: 'dishItem',
          },
        },
        { $unwind: '$dishItem' },

        // Merge order count + time into dish item
        {
          $addFields: {
            dishItem: {
              $mergeObjects: [
                '$dishItem',
                {
                  totalOrderCount: '$items.totalOrderCount',
                  latestOrderTime: '$items.latestOrderTime',
                },
              ],
            },
          },
        },
        {
          $group: {
            _id: '$_id',
            restaurant: { $first: '$restaurant' },
            items: { $push: '$dishItem' },
          },
        },

        // Final structure
        {
          $project: {
            _id: 0,
            restaurant: {
              $mergeObjects: [
                '$restaurant',
                {
                  likedRestaurant: '$restaurant.likedRestaurant',
                  items: '$items',
                },
              ],
            },
          },
        },
      ]);

      await session.commitTransaction();
      session.endSession();

      // ✅ Add distanceInKm in JS (since $function is not supported)
      const resultWithDistance = result.map((r) => {
        const restId = r.restaurant._id.toString();
        const distanceInKm = distanceMap[restId] || 0;
        return {
          ...r,
          restaurant: {
            ...r.restaurant,
            distanceInKm,
          },
        };
      });

      return resultWithDistance;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw new Error(err.message);
    }
  }

  async RecomendedOrder(lat: number, lng: number, user_id?: string) {
    const maxDistanceInMeters = 10 * 1000;

    // Step 1: Find nearby restaurants that are online and approved
    const nearbyRestaurants = await this.foodOrderModel.db
      .collection('restaurants')
      .aggregate([
        {
          $geoNear: {
            near: { type: 'Point', coordinates: [lng, lat] },
            distanceField: 'distance',
            maxDistance: maxDistanceInMeters,
            spherical: true,
          },
        },
        {
          $match: { is_online: true },
        },
        {
          $lookup: {
            from: 'vendors',
            localField: 'vendor_id',
            foreignField: '_id',
            as: 'vendor',
          },
        },
        { $unwind: '$vendor' },
        {
          $match: {
            'vendor.is_deleted': false,
            'vendor.is_kyc_completed': true,
            'vendor.is_active': true,
            'vendor.bank_detail.status': 'approved',
            'vendor.fssai_detail.status': 'approved',
            'vendor.gstn_detail.status': 'approved',
            'vendor.pan_detail.status': 'approved',
          },
        },
        {
          $project: {
            _id: 1,
            name: 1,
            vendor_id: 1,
            about: 1,
            address: 1,
            phone: 1,
            email: 1,
            location: 1,
            timings: 1,
            createdAt: 1,
            updatedAt: 1,
            banner: 1,
            reason_to_offline: 1,
            gst_percentage: 1,
            restaurant_charge: 1,
            vendor: 1,
            distance: 1,
            distanceInKm: { $round: [{ $divide: ['$distance', 1000] }, 2] },
          },
        },
      ])
      .toArray();

    if (nearbyRestaurants.length === 0) {
      return {
        data: [],
        likedRestaurants: [],
        message: 'No nearby restaurants found matching all criteria',
      };
    }

    const restaurantIds = nearbyRestaurants.map((r) => r._id);

    // Step 2: Get liked restaurant IDs if user_id is provided
    let likedRestaurantIds: string[] = [];

    if (user_id) {
      const liked = await this.foodOrderModel.db
        .collection('liked_restaurants')
        .find({ user_id })
        .project({ restaurant_id: 1 })
        .toArray();

      likedRestaurantIds = liked.map((l) => l.restaurant_id.toString());
    }

    // Step 3: Aggregate most ordered food items from nearby restaurants
    const data = await this.foodOrderModel.aggregate([
      { $unwind: '$cart_items' },
      {
        $group: {
          _id: '$cart_items.food_item_id',
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'dish-item',
          localField: '_id',
          foreignField: '_id',
          as: 'item',
        },
      },
      { $unwind: '$item' },
      {
        $match: {
          'item.restaurant_id': { $in: restaurantIds },
        },
      },
      {
        $lookup: {
          from: 'restaurants',
          localField: 'item.restaurant_id',
          foreignField: '_id',
          as: 'restaurant',
        },
      },
      { $unwind: '$restaurant' },
      {
        $addFields: {
          'item.quantity': 0,
          'restaurant.distanceInKm': {
            $round: [
              {
                $divide: [
                  {
                    $let: {
                      vars: {
                        lat1: lat,
                        lng1: lng,
                        lat2: {
                          $arrayElemAt: ['$restaurant.location.coordinates', 1],
                        },
                        lng2: {
                          $arrayElemAt: ['$restaurant.location.coordinates', 0],
                        },
                      },
                      in: {
                        $multiply: [
                          6371,
                          {
                            $acos: {
                              $add: [
                                {
                                  $multiply: [
                                    { $cos: { $degreesToRadians: '$$lat1' } },
                                    { $cos: { $degreesToRadians: '$$lat2' } },
                                    {
                                      $cos: {
                                        $subtract: [
                                          { $degreesToRadians: '$$lng2' },
                                          { $degreesToRadians: '$$lng1' },
                                        ],
                                      },
                                    },
                                  ],
                                },
                                {
                                  $multiply: [
                                    { $sin: { $degreesToRadians: '$$lat1' } },
                                    { $sin: { $degreesToRadians: '$$lat2' } },
                                  ],
                                },
                              ],
                            },
                          },
                        ],
                      },
                    },
                  },
                  1,
                ],
              },
              2,
            ],
          },
          'restaurant.isLiked': {
            $in: [{ $toString: '$restaurant._id' }, likedRestaurantIds],
          },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    return {
      data,
      nearbyRestaurants,
      likedRestaurants: likedRestaurantIds, // optional, can be removed if not needed
      message: 'Nearby restaurants and recommended items fetched successfully',
    };
  }

  async OrderOfRestaurant(restaurant_id) {
    const session = this.foodOrderModel.db.startSession();
    try {
      (await session).startTransaction();
      let data = await this.foodOrderModel.aggregate([
        {
          $match: {
            restaurant_id: getObjectId(restaurant_id),
          },
        },
        {
          $lookup: {
            from: 'restaurants',
            foreignField: '_id',
            localField: 'restaurant_id',
            as: 'restaurant',
          },
        },
        {
          $unwind: {
            path: '$restaurant',
            preserveNullAndEmptyArrays: true, // Optional
          },
        },
        {
          $lookup: {
            from: 'customers',
            foreignField: '_id',
            localField: 'customer_id',
            as: 'customer',
          },
        },
        {
          $unwind: {
            path: '$customer',
            preserveNullAndEmptyArrays: true,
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
      ]);
      (await session).commitTransaction();
      return data;
    } catch (err) {
      (await session).abortTransaction();
    } finally {
      (await session).endSession();
    }
  }
  /*****Rider accepted the order **** */
  async riderAcceptOrder(riderAcceptOrderDto: RiderAcceptOrderDto, rider: any) {
    console.log('riderAcceptOrderDto', riderAcceptOrderDto);
    let rinfo = await this.riderService.getLoggedInRiderInfo(rider.id);
    // console.log("Rider Info :--",rinfo);
    if (rinfo.availability_status != 'available' || rinfo.is_online == false) {
      return 'UNAVAILABLE';
    }

    let u = await this.foodOrderModel.findOneAndUpdate(
      {
        _id: getObjectId(riderAcceptOrderDto.parcel_id),
        status: 'find-rider',
      },
      {
        $set: {
          rider_id: getObjectId(rider.id),
          status: 'accepted',
        },
      },
      {
        new: true,
      },
    );
    console.log('Update Food order model:', u);
    if (!u) {
      return 'ALREADY_ACCEPTED';
    }

    this.location.server.emit('remove-tracking-id', {
      user_id: u.rider_id,
      order_id: u._id,
    });
    let riderAvailableDto = new RiderAvailableDto();
    riderAvailableDto.availability_status = 'occupied';
    let rider_data = await this.riderService.updateRiderAvailability(
      riderAvailableDto,
      rider.id,
    );
    let data = await this.foodOrderModel.aggregate([
      {
        $match: {
          _id: getObjectId(riderAcceptOrderDto.parcel_id),
        },
      },
      {
        $lookup: {
          from: 'riders',
          localField: 'rider_id',
          foreignField: '_id',
          as: 'rider',
        },
      },
      {
        $lookup: {
          from: 'customers',
          localField: 'customer_id',
          foreignField: '_id',
          as: 'customer',
        },
      },
      {
        $unwind: {
          path: '$rider',
          preserveNullAndEmptyArrays: true, // Optional: keep parcels with no matching riders
        },
      },
      {
        $unwind: {
          path: '$customer',
          preserveNullAndEmptyArrays: true, // Optional: keep parcels with no matching riders
        },
      },
      {
        $project: {
          _id: 1,
          customer_id: 1,
          rider_id: 1,
          sender_address: 1,
          receiver_address: 1,
          billing_detail: 1,
          weight: 1,
          type: 1,
          order_type: 1,
          payment_mode: 1,
          status: 1,
          total_amount: 1,
          distance: 1,
          parcel_otp: 1,
          refund_amt: 1,
          refund_status: 1,
          secure: 1,
          rider: {
            _id: '$rider._id',
            name: '$rider.name',
            email: '$rider.email',
            phone: '$rider.phone',
            availability_status: '$rider.availability_status',
            profile_pic: '$rider.profile_pic',
            geo_location: '$rider.current_location',
            vehicle_info: '$rider.vehicle_info',
          },
          customer: {
            _id: '$customer._id',
            name: '$customer.name',
            email: '$customer.email',
            phone: '$customer.phone',
            profile_pic: '$customer.profile_pic',
            geo_location: '$customer.current_location',
          },
        },
      },
    ]);
    let data2 = await this.customerModel.findOne({
      _id: getObjectId(data[0].customer_id),
    });
    // console.log({...data[0],route:"searchingRide"})

    let ndata = data[0];
    ndata.route = 'searchingRide';
    let message = {
      notification: {
        title: 'Order accepted',
        body: 'Your order is accepted',
        icon: 'ic_launcher',
      },
      data: {
        notification_data: JSON.stringify(ndata),
        route: 'searchingRide',
      },
      token: data2.fcm_token,
      android: {
        priority: 'high',
      },
      apns: {
        headers: {
          'apns-priority': '10',
        },
        payload: {
          aps: {
            alert: {
              title: 'Order accepted',
              body: 'Your order is accepted',
              icon: 'ic_launcher',
            },
            'content-available': 1,
          },
        },
      },
    };
    //     console.log(message)
    await this.firebaseCustomer.messaging().send(message);
    return data ? data[0] : u;
  }
  async declineStatus(body) {
    return await this.foodOrderModel.findOneAndUpdate(
      {
        _id: getObjectId(body.food_order_id),
      },
      {
        $set: {
          ...body,
        },
      },
      {
        new: true,
      },
    );
  }

  async getOrderHistory(
    restaurant_id: string,
    status: string,
    search?: string,
    limit: number = 20,
  ) {
    // const statusFilter =
    //   status === 'all' ? ['completed', 'declined', 'cancelled'] : [status];

    let statusFilter: string[];

    if (status === 'all') {
      statusFilter = ['completed', 'declined', 'cancelled'];
    } else if (status === 'declined') {
      // Treat declined as declined + cancelled
      statusFilter = ['declined', 'cancelled'];
    } else {
      statusFilter = [status];
    }

    const matchStage: any = {
      restaurant_id: new mongoose.Types.ObjectId(restaurant_id),
      status: { $in: statusFilter },
    };

    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim().split('').join('.*'), 'i');
      const parsedNumber = parseFloat(search);

      const orConditions: any[] = [
        { order_id: regex },
        { transaction_id: regex },
        { coupon_code: regex },
        { payment_method_id: regex },
        { invoice_no: regex },
        { 'customer.name': regex },
        { 'food_item_info.name': regex },
        { 'food_item_info.veg_non_veg': regex },
      ];

      if (!isNaN(parsedNumber)) {
        orConditions.push({ total_amount: parsedNumber });
        orConditions.push({ original_total_amount: parsedNumber });
        orConditions.push({ 'cart_items.food_item_price': parsedNumber });
      }

      matchStage.$or = orConditions;
    }

    const orders = await this.foodOrderModel.aggregate([
      { $match: matchStage },
      { $sort: { createdAt: -1 } },
      { $limit: limit },

      {
        $project: {
          _id: 1,
          order_id: 1,
          transaction_id: 1,
          status: 1,
          total_amount: 1,
          delivery_address: 1,
          item_sub_total_amount: 1,
          after_discount_sub_amt: 1,
          coupon_code: 1,
          tax_amount: 1,
          coupon_amount: 1,
          packing_fee: 1,
          refund_amt: 1,
          refund_status: 1,
          remaining_balance_amt: 1,
          org_pay_amt: 1,
          admin_pay_amt: 1,
          offer_details: 1,
          status_timing: 1,
          original_total_amount: 1,
          invoice_no: 1,
          payment_method_id: 1,
          createdAt: 1,
          delivery_fee: 1,
          distance_from_customer: 1,
          restaurant_charge_amount: 1,
          payment_status: 1,
          cart_items: 1,
          restaurant_id: 1,
          customer_id: 1,
        },
      },
    ]);

    // ✅ Step 1: Collect all unique food_item_ids
    const allFoodItemIds = new Set<string>();
    for (const order of orders) {
      const cartItems = order.cart_items || [];
      cartItems.forEach((ci: any) => {
        if (ci.food_item_id) {
          allFoodItemIds.add(ci.food_item_id.toString());
        }
      });
    }

    // ✅ Step 2: Fetch food item details
    const foodItems = await this.dishItemModel
      .find({ _id: { $in: Array.from(allFoodItemIds) } })
      .select('_id name image veg_nonveg')
      .lean();

    const foodItemMap = new Map<string, any>();
    foodItems.forEach((item) => {
      foodItemMap.set(item._id.toString(), item);
    });

    // ✅ Step 3: Fetch restaurant & customer data for lookup
    const customerIds = [
      ...new Set(orders.map((o) => o.customer_id?.toString()).filter(Boolean)),
    ];
    const restaurantIds = [
      ...new Set(
        orders.map((o) => o.restaurant_id?.toString()).filter(Boolean),
      ),
    ];

    const customers = await this.customerModel
      .find({ _id: { $in: customerIds } })
      .select('_id name profile_pic')
      .lean();
    const restaurants = await this.restaurantModel
      .find({ _id: { $in: restaurantIds } })
      .select(
        '_id name vendor_id banner food_rating_avg packaging_rating_avg taste_rating_avg total_food_reviews value_rating_avg',
      )
      .lean();

    const customerMap = new Map<string, any>();
    customers.forEach((c) => customerMap.set(c._id.toString(), c));

    const restaurantMap = new Map<string, any>();
    restaurants.forEach((r) => restaurantMap.set(r._id.toString(), r));

    // ✅ Step 4: Enrich orders with cart items, customer, restaurant & billing
    const enrichedOrders = orders.map((order) => {
      const enrichedCartItems = (order.cart_items || []).map((ci: any) => {
        const foodItem = foodItemMap.get(ci.food_item_id?.toString()) || {};
        return {
          ...ci,
          food_item_name: foodItem.name || null,
          food_item_image: foodItem.image || null,
          veg_non_veg: foodItem.veg_nonveg || null,
        };
      });

      return {
        ...order,
        cart_items: enrichedCartItems,
        customer: customerMap.get(order.customer_id?.toString()) || null,
        restaurant: restaurantMap.get(order.restaurant_id?.toString()) || null,
        billing_detail: {
          delivery_fee: order.delivery_fee ?? 0,
          discount: order.coupon_amount ?? 0,
          distance_fee: order.distance_from_customer ?? 0,
          gst_fee: order.tax_amount ?? 0,
          platform_fee: order.packing_fee ?? 0,
          item_sub_total_amount: order.item_sub_total_amount ?? 0,
          after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
          total_amount: order.total_amount ?? 0,
          coupon_code: order.coupon_code ?? '',
          coupon_amount: order.coupon_amount ?? 0,
          restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
          payment_method_id: order.payment_method_id ?? '',
          transaction_id: order.transaction_id ?? '',
          payment_status: order.payment_status ?? '',
          invoice_no: order.invoice_no ?? '',
          tax_amount: order.tax_amount ?? '',
        },
      };
    });

    return enrichedOrders;
  }

  async generateVendorOrderReport(restaurantId: string, range: string) {
    const now = new Date();
    let startDate: Date | null = null;

    switch (range) {
      case 'week':
        startDate = new Date();
        startDate.setDate(now.getDate() - 7);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      case 'day':
        startDate = new Date();
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'all':
      default:
        startDate = null;
        break;
    }

    const matchConditions: any = {
      restaurant_id: new mongoose.Types.ObjectId(restaurantId),
      status: 'completed',
    };

    if (startDate) {
      matchConditions.createdAt = { $gte: startDate };
    }

    const aggregation = await this.foodOrderModel.aggregate([
      { $match: matchConditions },

      // Join with restaurant collection
      {
        $lookup: {
          from: 'restaurants',
          localField: 'restaurant_id',
          foreignField: '_id',
          as: 'restaurant_info',
        },
      },
      {
        $unwind: {
          path: '$restaurant_info',
          preserveNullAndEmptyArrays: true, // just in case
        },
      },

      {
        $group: {
          _id: null,
          total_orders: { $sum: 1 },
          total_revenue: { $sum: '$total_amount' },
          gst_collection: { $sum: '$tax_amount' },
          restaurant_charge: { $sum: '$restaurant_charge_amount' },
          coupon_discount: { $sum: '$coupon_amount' },
          admin_share: { $sum: '$admin_pay_amt' },
          delivery_fee: { $sum: '$delivery_fee' },
          packing_fee: { $sum: '$packing_fee' },
          offer_applied_count: {
            $sum: {
              $cond: [{ $eq: ['$is_offer_applied', true] }, 1, 0],
            },
          },
          restaurant: { $first: '$restaurant_info' }, // ✅ Grab full restaurant info
        },
      },
    ]);

    const stats = aggregation[0] || {
      total_orders: 0,
      total_revenue: 0,
      gst_collection: 0,
      restaurant_charge: 0,
      coupon_discount: 0,
      admin_share: 0,
      delivery_fee: 0,
      packing_fee: 0,
      offer_applied_count: 0,
      tds_collection: 0,
      restaurant: {},
    };

    // Placeholder for impressions/visits
    const total_impression = 0;
    const total_visits = 0;

    return {
      total_impression,
      total_visits,
      total_orders: stats.total_orders,
      total_revenue: stats.total_revenue,
      gst_collection: stats.gst_collection,
      // delivery_fee_total: stats.delivery_fee,
      coupon_discount_total: stats.coupon_discount,
      restaurant_charge_total: stats.restaurant_charge,
      offer_applied_count: stats.offer_applied_count,
      restaurant_total_collection: stats.restaurant.total_org_amt,
      tds_collection: stats.tds_collection || 0,
      restaurant: stats.restaurant, // ✅ Add restaurant info in final response
    };
  }

  // 🔽 PAYMENT STARTS HERE
  async getRestaurantPaymentLogs(
    restaurantId: string,
    status: string = 'all',
    search: string = '',
  ) {
    const matchConditions: any = {
      _id: new mongoose.Types.ObjectId(restaurantId),
    };

    const paymentMatch: any = {};

    if (status && status !== 'all') {
      paymentMatch['payment_logs.status'] = { $regex: status, $options: 'i' };
    }

    const pipeline: any[] = [
      { $match: matchConditions },
      { $unwind: '$payment_logs' },

      ...(Object.keys(paymentMatch).length ? [{ $match: paymentMatch }] : []),

      {
        $lookup: {
          from: 'food-order',
          localField: 'payment_logs.order_id',
          foreignField: 'order_id',
          as: 'order_details',
        },
      },
      { $unwind: { path: '$order_details', preserveNullAndEmptyArrays: true } },

      {
        $lookup: {
          from: 'customers',
          localField: 'order_details.customer_id',
          foreignField: '_id',
          as: 'customer',
        },
      },
      { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },

      {
        $project: {
          order_id: '$payment_logs.order_id',
          total_amount: '$payment_logs.amount',
          transaction_number: '$payment_logs.transaction_id',
          created_at: '$payment_logs.date',
          status: '$payment_logs.status',
          name: '$customer.name',
          refund_id: '$payment_logs.refund_id',
          formatted_date: {
            $dateToString: {
              format: '%d/%m/%Y',
              date: '$payment_logs.date',
            },
          },
          // Include fields needed for search
          payment_method: '$payment_logs.payment_method',
          transaction_type: '$payment_logs.transaction_type',
          invoice_no: '$payment_logs.invoice_no',
        },
      },

      ...(search
        ? [
            {
              $match: {
                $or: [
                  { total_amount: { $regex: search, $options: 'i' } },
                  { order_id: { $regex: search, $options: 'i' } },
                  { status: { $regex: search, $options: 'i' } },
                  { transaction_number: { $regex: search, $options: 'i' } },
                  { name: { $regex: search, $options: 'i' } },
                  { payment_method: { $regex: search, $options: 'i' } },
                  { transaction_type: { $regex: search, $options: 'i' } },
                  { invoice_no: { $regex: search, $options: 'i' } },
                ],
              },
            },
          ]
        : []),

      {
        $group: {
          _id: '$formatted_date',
          data: {
            $push: {
              order_id: '$order_id',
              invoice_no: '$invoice_no',
              payment_method: '$payment_method',
              transaction_type: '$transaction_type',
              total_amount: '$total_amount',
              transaction_number: '$transaction_number',
              created_at: '$created_at',
              status: '$status',
              name: '$name',
              refund_id: '$refund_id',
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          title: '$_id',
          data: 1,
        },
      },
      { $sort: { title: -1 } },
    ];

    return await this.restaurantModel.aggregate(pipeline);
  }

  // 🔼 PAYMENT ENDS HERE

  // ✅ Initialize Razorpay client once at top level
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });

  async cancelFoodOrderByCustomer(order_id: string) {
    try {
      // ✅ Find the order by its ID
      const order = await this.foodOrderModel.findById(order_id);

      if (!order) {
        console.log('❌ Order not found');
        return { success: false, message: 'Order not found' };
      }

      const istNow = new Date();
      const originalStatus = order.status;

      // ✅ Debug Logs
      console.log('🔍 Original Order Status:', originalStatus);
      console.log('🔍 Transaction ID:', order.transaction_id);
      console.log('🔍 Payment Amount (org_pay_amt):', order.org_pay_amt);

      // ✅ Initialize status_timing if not present
      if (!order.status_timing) {
        order.status_timing = {
          waiting_for_confirmation: order.createdAt || istNow,
          cooking: null,
          packing_processing: null,
          ready_to_pickup: null,
          picked: null,
          declined: null,
          completed: null,
          cancelled: null,
          refund_initiated: null,
          refund_completed: null,
        };
      }

      // ✅ Update order status and cancellation reason
      order.status = 'cancelled';
      order.status_timing.cancelled = istNow;
      order.reason_of_cancellation =
        'Customer-initiated cancellation before order confirmation.';

      let refundAmount = 0;
      order.refund_status = 'not_applicable';

      let razorpayRefundId = null;

      // ✅ Check refund eligibility
      if (originalStatus === 'waiting_for_confirmation') {
        console.log('✅ Order eligible for refund');

        refundAmount = order.org_pay_amt || 0;
        const refundAmountPaise = Math.floor(refundAmount * 100); // ✅ Floor to avoid exceeding captured amount

        const refundTotalAmount = Math.floor(order.total_amount * 100); // ✅ Floor to avoid exceeding captured amount

        console.log('➡️ Initiating Razorpay refund...');
        console.log('Refund Amount (in paise, floored):', refundAmountPaise);

        try {
          // ✅ Razorpay refund API call
          const refund = await this.razorpay.payments.refund(
            order.transaction_id,
            {
              amount: refundTotalAmount,
              speed: 'normal',
            },
          );

          console.log('✅ Razorpay Refund Response:', refund);

          order.refund_amt = order.total_amount; // Store exact refunded amount
          order.refund_status = 'initiated';
          order.status_timing.refund_initiated = istNow;
          razorpayRefundId = refund.id;
          order.razorpay_refund_id = razorpayRefundId;

          console.log('✅ Razorpay Refund ID:', razorpayRefundId);
        } catch (refundErr) {
          console.error(
            '❌ Razorpay refund failed:',
            refundErr?.error?.description || refundErr,
          );
          return {
            success: false,
            message: 'Razorpay refund failed',
          };
        }
      } else {
        console.log('⛔ Refund not applicable. Order status:', originalStatus);
        refundAmount = 0;
        order.refund_amt = 0;
      }

      order.markModified('status_timing');

      // ✅ Prepare and save refund log (if applicable)
      if (order.refund_amt > 0) {
        const refundLog = {
          amount: order.refund_amt,
          status: 'refund',
          date: istNow,
          order_id: order.order_id,
          invoice_no: order.invoice_no,
          transaction_id: order.transaction_id,
          transaction_type: 'Debit',
          payment_method: order.payment_method_id || '',
          refund_id: razorpayRefundId,
        };

        // ✅ Update restaurant financials
        await this.restaurantModel.updateOne(
          { _id: order.restaurant_id },
          {
            $push: { payment_logs: refundLog },
            $inc: { total_org_amt: -order.refund_amt },
          },
        );
      }

      // ✅ Save order changes
      await order.save();

      // ✅ Fetch related models
      const restaurant = await this.restaurantModel.findById(
        order.restaurant_id,
      );
      const vendor = await this.vendorModel.findById(restaurant.vendor_id);
      const customer = await this.customerModel
        .findById(order.customer_id)
        .lean();

      // ✅ Send cancellation notification
      await this.sendCustomerOrderCancelNotification(
        vendor,
        order,
        restaurant,
        customer,
      );

      console.log('✅ Order cancelled successfully');

      return {
        success: true,
        message: 'Order cancelled and refund initiated successfully',
        data: {
          order,
          restaurant,
        },
      };
    } catch (err) {
      console.error('❌ Error in cancelFoodOrderByCustomer:', err);
      throw new Error('Failed to cancel order');
    }
  }

  private async sendCustomerOrderCancelNotification(
    vendor: any,
    order: any,
    restaurant: any,
    customer: any,
  ) {
    // Step 1: Get all device tokens for the restaurant team
    const tokens = await this.deviceTokenModel.find({
      restaurant_id: restaurant?._id,
      fcm_token: { $ne: null },
    });

    if (!tokens || tokens.length === 0) {
      console.log(
        `⚠️ No FCM tokens found for team members of vendor ${vendor?._id} and restaurant ${restaurant?._id}`,
      );
      return;
    }

    // Step 2: Prepare notification data
    const notificationData = {
      _id: order._id?.toString() || '',
      order_id: order.order_id?.toString() || '',
      invoice_no: order.invoice_no?.toString() || '',
      total_amount: order.total_amount?.toString() || '',
      payment_status: order.payment_status?.toString() || '',
      customer_name: customer?.name?.toString() || '',
      customer_phone: customer?.phone?.toString() || '',
      restaurant_name: restaurant?.name?.toString() || '',
      restaurant_location: restaurant?.address?.toString() || '',
      restaurant_id: restaurant?._id?.toString() || '',
    };

    // Step 3: Send notifications in parallel to all tokens
    const sendPromises = tokens.map((tokenDoc) => {
      const token = tokenDoc.fcm_token;

      const message = {
        token,
        notification: {
          title: '❌ Order Cancelled',
          body: `Order #${order.order_id} has been cancelled by ${customer?.name || 'the customer'}.`,
        },
        data: {
          notification_data: JSON.stringify(notificationData),
          route: 'cancelCustomer',
        },
        // 🔹 Android configuration
        android: {
          priority: 'high',
          notification: {
            icon: 'ic_launcher',
            color: '#FF5733', // Highlight color
          },
        },

        // 🔹 iOS (APNs) configuration
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              alert: {
                title: '❌ Order Cancelled',
                body: `Order #${order.order_id} has been cancelled by ${customer?.name || 'the customer'}.`,
              },
              sound: 'default', // 🔔 ensures iOS plays sound
              'content-available': 1,
            },
          },
        },
      };

      return this.firebaseVendor
        .messaging()
        .send(message)
        .then((response) => {
          console.log(
            `✅ Cancellation notification sent to token: ${token}`,
            response,
          );
        })
        .catch((err) => {
          console.error(
            `❌ Error sending cancellation notification to token: ${token}`,
            err.message,
          );
        });
    });

    await Promise.all(sendPromises);
  }

  async getOrderIDWiseDetails(order_id: string) {
    try {
      // 1. Find order using custom order_id
      const order = await this.foodOrderModel
        .findOne({ order_id }) // custom field
        .populate('customer_id', 'name email phone profile_pic')
        .populate('rider_id', 'name phone email profile_pic vehicle_info')
        .populate('restaurant_id', 'name phone address location banner')
        .lean();

      if (!order) {
        return null;
      }

      // 2. Extract food item IDs
      const foodItemIds = [
        ...new Set(
          (order.cart_items || []).map((item) => item.food_item_id?.toString()),
        ),
      ];

      // 3. Fetch food items
      const foodItems = await this.dishItemModel
        .find({ _id: { $in: foodItemIds.map((id) => getObjectId(id)) } })
        .select('_id name image veg_nonveg')
        .lean();

      // 4. Map food items by ID
      const foodItemsMap = {};
      for (const food of foodItems) {
        foodItemsMap[food._id.toString()] = food;
      }

      // 5. Enrich cart items
      const enrichedCartItems = (order.cart_items || []).map((ci: any) => {
        const foodItem = foodItemsMap[ci.food_item_id?.toString()] || {};
        return {
          ...ci,
          food_item_name: foodItem.name || null,
          food_item_image: foodItem.image || null,
          veg_non_veg: foodItem.veg_nonveg || null,
        };
      });

      // 6. Return without cart_items
      const { cart_items, ...rest } = order;

      return {
        ...rest,
        cartitems: enrichedCartItems,
      };
    } catch (err) {
      console.error('❌ Error in getOrderIDWiseDetails:', err);
      throw new Error('Failed to fetch order details');
    }
  }

  async getRestaurantPendingPaymentDetails(restaurantId: string) {
    try {
      // 1️⃣ Get all pending payments for the restaurant
      const paymentDetailsList = await this.restaurantPaymentModel
        .find({
          restaurant_id: getObjectId(restaurantId),
          status: 'pending',
        })
        .populate('vendor_id', 'name email phone')
        .populate('restaurant_id', 'name address location')
        .lean();

      if (!paymentDetailsList.length) {
        return null;
      }

      // 2️⃣ Get all order IDs from all payments
      const allOrderIds = paymentDetailsList.flatMap((payment) =>
        payment.order_log.map((o) => o.order_id),
      );

      // 3️⃣ Fetch all matching food orders
      const foodOrders = await this.foodOrderModel
        .find({ order_id: { $in: allOrderIds } })
        .select(
          `
        order_id total_amount status createdAt cart_items
        delivery_fee coupon_amount distance_from_customer tax_amount
        packing_fee item_sub_total_amount after_discount_sub_amt
        coupon_code restaurant_charge_amount payment_method_id
        transaction_id payment_status invoice_no delivery_address refund_amt refund_status reason_of_cancellation razorpay_refund_id

      `,
        )
        .lean();

      // 4️⃣ Collect all unique food_item_ids from cart_items
      const foodItemIds = [
        ...new Set(
          foodOrders.flatMap((order) =>
            (order.cart_items || []).map((item) =>
              item.food_item_id?.toString(),
            ),
          ),
        ),
      ].filter(Boolean);

      // 5️⃣ Fetch dish details from dishItemModel
      const foodItems = await this.dishItemModel
        .find({ _id: { $in: foodItemIds.map((id) => getObjectId(id)) } })
        .select('_id name image')
        .lean();

      const foodItemsMap = {};
      for (const food of foodItems) {
        foodItemsMap[food._id.toString()] = food;
      }

      // 6️⃣ Enrich each order's cart_items with name & image and add billing_detail
      const foodOrderMap = {};
      for (const order of foodOrders) {
        const enrichedCartItems = (order.cart_items || []).map((item) => {
          const food = foodItemsMap[item.food_item_id?.toString()];
          return {
            ...item,
            food_item_name: food?.name || '',
            food_item_image: food?.image || '',
          };
        });

        foodOrderMap[order.order_id] = {
          ...order,
          cart_items: enrichedCartItems,
          // billing_detail: {
          //   delivery_fee: order.delivery_fee ?? 0,
          //   discount: order.coupon_amount ?? 0,
          //   distance_fee: order.distance_from_customer ?? 0,
          //   gst_fee: order.tax_amount ?? 0,
          //   platform_fee: order.packing_fee ?? 0,
          //   item_sub_total_amount: order.item_sub_total_amount ?? 0,
          //   after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
          //   total_amount: order.total_amount ?? 0,
          //   coupon_code: order.coupon_code ?? '',
          //   coupon_amount: order.coupon_amount ?? 0,
          //   restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
          //   payment_method_id: order.payment_method_id ?? '',
          //   transaction_id: order.transaction_id ?? '',
          //   payment_status: order.payment_status ?? '',
          //   invoice_no: order.invoice_no ?? '',
          //   tax_amount: order.tax_amount ?? '',
          // },
        };
      }

      // 7️⃣ Merge enriched order details into each payment log
      const updatedPaymentDetails = paymentDetailsList.map((payment) => ({
        ...payment,
        order_log: payment.order_log.map((log) => ({
          ...log,
          food_order_details: foodOrderMap[log.order_id] || null,
        })),
      }));

      return updatedPaymentDetails;
    } catch (error) {
      console.error(
        '❌ Error fetching restaurant paid payment details:',
        error,
      );
      throw error;
    }
  }

  async getRestaurantPendingPaidPaymentDetails(body: any) {
    // 1️⃣ Build filter base (include pending + failure)
    const filter: any = { status: { $in: ['pending', 'failed'] } };

    if (body?.restaurant_id) {
      filter.restaurant_id = body.restaurant_id;
    }

    if (body?.vendor_id) {
      filter.vendor_id = body.vendor_id;
    }

    // 2️⃣ Get start & end of current week (Mon–Sun)
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0=Sun, 1=Mon, ...
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7)); // move back to Monday
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    // 3️⃣ Format dates like "25 Aug 2025"
    const formatDate = (date: Date) => {
      const options: Intl.DateTimeFormatOptions = {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      };
      return date.toLocaleDateString('en-GB', options).replace(/ /g, ' ');
    };

    const currentCycle = `${formatDate(monday)} - ${formatDate(sunday)}`;

    // 4️⃣ Exclude current week cycle
    filter.payout_cycle = { $ne: currentCycle };

    // 5️⃣ Fetch data
    const paymentDetailsList = await this.restaurantPaymentModel
      .find(filter)
      .populate('vendor_id', 'name email phone bank_detail')
      .populate('restaurant_id', 'name address location')
      .lean();

    if (!paymentDetailsList.length) {
      return {
        statusCode: 404,
        status: 'error',
        message: 'No old pending or failed payments found',
        data: [],
      };
    }

    return {
      statusCode: 200,
      status: 'success',
      message: 'Old pending/failed payments retrieved successfully',
      data: paymentDetailsList,
    };
  }

  async updateRestaurantPendingPaymentList(body: any) {
    const rows = Array.isArray(body?.rows) ? body.rows : [];
    if (!rows.length) {
      return { statusCode: 400, status: 'error', message: 'rows is required' };
    }

    const ALLOWED_STATUS = ['pending', 'paid', 'failed', 'success'];

    // map incoming rows
    const mapped = rows.map((r, index) => {
      let status = String(r['Status'] || '')
        .toLowerCase()
        .trim();

      // ✅ validate allowed status
      if (!ALLOWED_STATUS.includes(status)) {
        throw new Error(
          `Row ${index + 2}: Invalid status "${r['Status']}". Allowed: ${ALLOWED_STATUS.join(', ')}`,
        );
      }

      // ✅ extract UTR & transaction id
      const utr = String(r['UTR'] || '').trim();
      const transactionId = String(r['Transaction Id'] || '').trim();

      // ✅ validation: if success/paid then utr & transaction id must be present
      if (
        (status === 'success' || status === 'paid') &&
        (!utr || !transactionId)
      ) {
        throw new Error(
          `Row ${index + 2}: UTR and Transaction Id are required when status is "${status}"`,
        );
      }

      return {
        record_id: r['Record Id'],
        payout_date: new Date(
          String(r['Payout Date']).replace(/(\d+)(st|nd|rd|th)/, '$1'),
        ),
        status,
        utr: utr || null,
        transaction_id: transactionId || null,
        updated_at_source: new Date(
          String(r['Updated At']).replace(/(\d+)(st|nd|rd|th)/, '$1'),
        ),
      };
    });

    const recordIds = mapped.map((r) => r.record_id);

    // validate record ids exist
    const existing = await this.restaurantPaymentModel
      .find({ _id: { $in: recordIds } })
      .select('_id status')
      .lean();

    const existingIds = new Set(existing.map((e) => String(e._id)));
    const missingIds = recordIds.filter((id) => !existingIds.has(String(id)));

    if (missingIds.length) {
      return {
        statusCode: 400,
        status: 'error',
        message: `Upload failed: Some records do not exist in system`,
        missingIds,
      };
    }

    // bulk update only if current status is pending or failed
    const bulkOps = mapped.map((row) => ({
      updateOne: {
        filter: { _id: row.record_id, status: { $in: ['pending', 'failed'] } },
        update: { $set: row },
      },
    }));

    const result = await this.restaurantPaymentModel.bulkWrite(bulkOps, {
      ordered: false,
    });

    return {
      statusCode: 200,
      status: 'success',
      message: 'Payment list updated successfully',
      total: mapped.length,
      updatedCount: result.modifiedCount, // ✅ how many actually updated
      skippedCount: mapped.length - result.modifiedCount, // ✅ skipped (likely paid ones)
    };
  }

  async getRestaurantSuccessPaymentList(body: any) {
    const filter: any = { status: 'paid' };

    // Filter by restaurant/vendor
    if (body?.restaurant_id) filter.restaurant_id = body.restaurant_id;
    // if (body?.vendor_id) filter.vendor_id = body.vendor_id;

    let startDate: Date | undefined;
    let endDate: Date | undefined;
    const now = new Date();

    // Use start_date and end_date from request if provided
    if (body?.start_date && body?.end_date) {
      startDate = new Date(body.start_date);
      endDate = new Date(body.end_date);
      endDate.setDate(endDate.getDate() + 1); // Include end day
    } else if (body?.date_filter) {
      // Calculate date range based on date_filter
      switch (body.date_filter) {
        case 'day':
          startDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
          );
          endDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate() + 1,
          );
          break;

        case 'week':
          const firstDayOfWeek = now.getDate() - now.getDay(); // Sunday start
          startDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            firstDayOfWeek,
          );
          endDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            firstDayOfWeek + 7,
          );
          break;

        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
          break;

        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          endDate = new Date(now.getFullYear() + 1, 0, 1);
          break;

        case 'custom':
          if (body?.start_date && body?.end_date) {
            startDate = new Date(body.start_date);
            endDate = new Date(body.end_date);
            endDate.setDate(endDate.getDate() + 1);
          }
          break;

        default:
          break;
      }
    }

    // Apply date filter only if startDate and endDate exist
    if (startDate && endDate) {
      filter.createdAt = { $gte: startDate, $lt: endDate };
    }

    // Fetch Data
    const paymentPaidList = await this.restaurantPaymentModel
      .find(filter)
      .populate('vendor_id', 'name email phone bank_details')
      .populate('restaurant_id', 'name address location')
      .lean();

    if (!paymentPaidList.length) {
      return {
        statusCode: 404,
        status: 'error',
        message: 'No paid restaurant payment list found.',
        data: [],
        start_date: startDate?.toISOString() || null,
        end_date: endDate?.toISOString() || null,
      };
    }

    // Collect all order IDs
    const allOrderIds = paymentPaidList.flatMap((payment) =>
      payment.order_log.map((o) => o.order_id),
    );

    // Fetch orders
    const foodOrders = await this.foodOrderModel
      .find({ order_id: { $in: allOrderIds } })
      .select(
        `
      order_id total_amount status createdAt cart_items
      delivery_fee coupon_amount distance_from_customer tax_amount
      packing_fee item_sub_total_amount after_discount_sub_amt
      coupon_code restaurant_charge_amount payment_method_id
      transaction_id payment_status invoice_no delivery_address refund_amt refund_status reason_of_cancellation razorpay_refund_id 
      org_pay_amt admin_pay_amt refund_status
    `,
      )
      .lean();

    // Collect all food_item_ids
    const foodItemIds = [
      ...new Set(
        foodOrders.flatMap((order) =>
          (order.cart_items || []).map((item) => item.food_item_id?.toString()),
        ),
      ),
    ].filter(Boolean);

    // Fetch food items
    const foodItems = await this.dishItemModel
      .find({ _id: { $in: foodItemIds.map((id) => getObjectId(id)) } })
      .select('_id name image')
      .lean();

    const foodItemsMap = {};
    for (const food of foodItems) {
      foodItemsMap[food._id.toString()] = food;
    }

    // Enrich orders
    const foodOrderMap = {};
    for (const order of foodOrders) {
      const enrichedCartItems = (order.cart_items || []).map((item) => {
        const food = foodItemsMap[item.food_item_id?.toString()];
        return {
          ...item,
          food_item_name: food?.name || '',
          food_item_image: food?.image || '',
        };
      });

      foodOrderMap[order.order_id] = {
        ...order,
        cart_items: enrichedCartItems,
      };
    }

    // Merge enriched order details into payments
    const updatedPaymentDetails = paymentPaidList.map((payment) => ({
      ...payment,
      order_log: payment.order_log.map((log) => ({
        ...log,
        food_order_details: foodOrderMap[log.order_id] || null,
      })),
    }));

    return {
      statusCode: 200,
      status: 'success',
      message: 'Restaurant Paid payment list retrieved successfully.',
      start_date: startDate?.toISOString() || null,
      end_date: endDate?.toISOString() || null,
      data: updatedPaymentDetails,
    };
  }

  async getVendorSuccessPaymentList(body: any) {
    const filter: any = { status: 'paid' };

    // Filter by vendor
    if (body?.restaurant_id) {
      filter.restaurant_id = getObjectId(body.restaurant_id);
    }
    // If no restaurant_id passed → show all vendors by default (do nothing extra)

    let startDate: Date | undefined;
    let endDate: Date | undefined;
    const now = new Date();

    // Use start_date and end_date from request if provided
    if (body?.start_date && body?.end_date) {
      startDate = new Date(body.start_date);
      endDate = new Date(body.end_date);
      endDate.setDate(endDate.getDate() + 1); // Include end day
    } else if (body?.date_filter) {
      switch (body.date_filter) {
        case 'day':
          startDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
          );
          endDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate() + 1,
          );
          break;

        case 'week':
          const firstDayOfWeek = now.getDate() - now.getDay();
          startDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            firstDayOfWeek,
          );
          endDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            firstDayOfWeek + 7,
          );
          break;

        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
          break;

        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          endDate = new Date(now.getFullYear() + 1, 0, 1);
          break;

        case 'custom':
          if (body?.start_date && body?.end_date) {
            startDate = new Date(body.start_date);
            endDate = new Date(body.end_date);
            endDate.setDate(endDate.getDate() + 1);
          }
          break;
      }
    }

    if (startDate && endDate) {
      filter.createdAt = { $gte: startDate, $lt: endDate };
    }

    // Fetch vendor payment list
    const paymentPaidList = await this.restaurantPaymentModel
      .find(filter)
      .populate('vendor_id', 'name email phone bank_details')
      .populate('restaurant_id', 'name address location')
      .lean();

    if (!paymentPaidList.length) {
      return {
        statusCode: 404,
        status: 'error',
        message: 'No paid restaurant payment list found.',
        data: [],
        start_date: startDate?.toISOString() || null,
        end_date: endDate?.toISOString() || null,
      };
    }

    // Collect all order IDs
    const allOrderIds = paymentPaidList.flatMap((payment) =>
      payment.order_log.map((o) => o.order_id),
    );

    // Fetch orders
    const foodOrders = await this.foodOrderModel
      .find({ order_id: { $in: allOrderIds } })
      .select(
        `
      order_id total_amount status createdAt cart_items
      delivery_fee coupon_amount distance_from_customer tax_amount
      packing_fee item_sub_total_amount after_discount_sub_amt
      coupon_code restaurant_charge_amount payment_method_id
      transaction_id payment_status invoice_no delivery_address refund_amt refund_status reason_of_cancellation razorpay_refund_id
      org_pay_amt admin_pay_amt refund_status
    `,
      )
      .lean();

    // Collect all food_item_ids
    const foodItemIds = [
      ...new Set(
        foodOrders.flatMap((order) =>
          (order.cart_items || []).map((item) => item.food_item_id?.toString()),
        ),
      ),
    ].filter(Boolean);

    // Fetch food items
    const foodItems = await this.dishItemModel
      .find({ _id: { $in: foodItemIds.map((id) => getObjectId(id)) } })
      .select('_id name image')
      .lean();

    const foodItemsMap = {};
    for (const food of foodItems) {
      foodItemsMap[food._id.toString()] = food;
    }

    // Enrich orders
    const foodOrderMap = {};
    for (const order of foodOrders) {
      const enrichedCartItems = (order.cart_items || []).map((item) => {
        const food = foodItemsMap[item.food_item_id?.toString()];
        return {
          ...item,
          food_item_name: food?.name || '',
          food_item_image: food?.image || '',
        };
      });

      foodOrderMap[order.order_id] = {
        ...order,
        cart_items: enrichedCartItems,
      };
    }

    // Merge enriched order details into payments
    const updatedPaymentDetails = paymentPaidList.map((payment) => ({
      ...payment,
      order_log: payment.order_log.map((log) => ({
        ...log,
        food_order_details: foodOrderMap[log.order_id] || null,
      })),
    }));

    return {
      statusCode: 200,
      status: 'success',
      message: 'Restaurant  Paid payment list retrieved successfully.',
      start_date: startDate?.toISOString() || null,
      end_date: endDate?.toISOString() || null,
      data: updatedPaymentDetails,
    };
  }
}
