import { Injectable, Inject } from '@nestjs/common';
import { Order } from './schema/order.schema';
import { CancelledOrders } from './schema/cancelledorders.schema';
import { Rider } from 'src/riders/entities/rider.schema';
import { Customer } from 'src/customer/schemas/customer.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { _500_error } from 'src/common/utilities/500';
import { LocationGateway } from 'src/common/utilities/locationGateway';
import { FoodOrder } from 'src/food/food-order/entities/food-order.entity';
import { Restaurant } from 'src/food/restaurant/entities/restaurant.entity';
@Injectable()
export class CommonService {
  constructor(
    @InjectModel('Order') private readonly Order: Model<Order>,
    @InjectModel('CancelledOrders')
    private readonly cancelledOrders: Model<CancelledOrders>,
    @InjectModel('Rider') private readonly riderModel: Model<Rider>,
    @InjectModel('Customer') private readonly customerModel: Model<Customer>,
    @Inject('FIREBASE_CUSTOMER') private readonly firebaseCustomer,
    @Inject('FIREBASE_RIDER') private readonly firebaseRider,
    private readonly location: LocationGateway,
    @InjectModel('FoodOrder') private readonly foodOrderModel: Model<FoodOrder>,
    @InjectModel('Restaurant')
    private readonly restaurantModel: Model<Restaurant>,
  ) {}
  /****Latest Completed Order of** */
  async recentCompletedOrder(user_id, body) {
    return await this.Order.findOne({
      customer_id: new mongoose.Types.ObjectId(user_id),
      order_type: body.type,
      status: 'completed',
    })
      .select(
        '-customer_feedback -rider_feedback -parcel_otp -rejected_by_riders -rating_to_rider  -reason_of_cancellation',
      )
      .sort({ createdAt: -1 });
  }
  /******* API NOT IN USE* ***** */
  async recentOrder(user_id, body) {
    if (body.sender == 'customer') {
      if (body.type == 'parcel') {
        return await this.Order.findOne({
          customer_id: new mongoose.Types.ObjectId(user_id),
          order_type: body.type,
          status: { $in: ['pending', 'find-rider'] },
        })
          .select(
            '-customer_feedback -rider_feedback -parcel_otp -rejected_by_riders -rating_to_rider ',
          )
          .sort({ createdAt: -1 });
      }
      if (body.type == 'ride') {
        return await this.Order.findOne({
          customer_id: new mongoose.Types.ObjectId(user_id),
          order_type: body.type,
          status: {
            $in: [
              'pending',
              'find-rider',
              'accepted',
              'arrive_to_pick',
              'picked',
            ],
          },
        })
          .select(
            '-customer_feedback -rider_feedback -parcel_otp -rejected_by_riders -rating_to_rider ',
          )
          .sort({ createdAt: -1 });
      }
    }
    if (body.sender == 'rider') {
      return await this.Order.findOne({
        rider_id: new mongoose.Types.ObjectId(user_id),
      })
        .select(
          '-customer_feedback -rider_feedback -parcel_otp -rejected_by_riders -rating_to_rider ',
        )
        .sort({ createdAt: -1 });
    }
    return null;
  }

  /*****Track order for customer*** */
  async TrackOrders(user_id) {
    // console.log('getting track order for user_id:', user_id);
    let data = await this.Order.aggregate([
      {
        $match: {
          status: { $in: ['picked', 'arrived_to_destination'] },
          customer_id: new mongoose.Types.ObjectId(user_id),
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
        $sort: { createdAt: -1 }, // Sort by createdAt field in descending order
      },
      {
        $project: {
          _id: 1,
          customer_id: 1,
          rider_id: 1,
          sender_address: 1,
          receiver_address: 1,
          billing_detail: 1,
          type: 1,
          order_type: 1,
          status: 1,
          total_amount: 1,
          distance: 1,
          order_id: 1,
          payment_mode: 1,
          tracking_id: 1,
          arrival_time: 1,
          parcel_otp: 1,
          secure: 1,
          rider: {
            _id: '$rider._id',
            name: '$rider.name',
            email: '$rider.email',
            phone: '$rider.phone',
            geo_location: '$rider.current_location',
            profile_pic: '$rider.profile_pic',
            average_rating: '$rider.average_rating',
            review_count: '$rider.review_count',
          },
          customer: {
            _id: '$customer._id',
            name: '$customer.name',
            email: '$customer.email',
            phone: '$customer.phone',
            profile_pic: '$customer.profile_pic',
            geo_location: '$rider.current_location',
          },
        },
      },
    ]);
    return data ? data : null;
  }

  // Haversine formula to calculate distance between two points in meters
  // ✅ Define haversine as a private method
  private haversine(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const R = 6371000; // Earth radius in meters
    const φ1 = lat1 * (Math.PI / 180);
    const φ2 = lat2 * (Math.PI / 180);
    const Δφ = (lat2 - lat1) * (Math.PI / 180);
    const Δλ = (lon2 - lon1) * (Math.PI / 180);

    const a =
      Math.sin(Δφ / 2) ** 2 +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }
  // async pendingOrderOfRiderList(rider_id) {
  //   try {
  //     //console.log('Fetching rider with ID:', rider_id);
  //     const rider = await this.riderModel.findById(rider_id).lean();

  //     if (!rider.is_online) {
  //       console.log('Rider is offline. No notifications will be shown.');
  //       return []; // return empty array or handle as you prefer
  //     }

  //     if (!rider || !rider.current_location) {
  //       console.log('Rider not found or missing location:', rider);
  //       throw new Error('Rider location not found');
  //     }

  //     const riderLng = Number(rider.current_location.lng);
  //     const riderLat = Number(rider.current_location.lat);
  //     const radiusInMeters = 10000;

  //     console.log('Rider location:', { riderLat, riderLng });

  //     const orders = await this.Order.aggregate([
  //       {
  //         $match: {
  //           status: { $in: ['find-rider'] },
  //           rejected_by_riders: { $nin: [rider_id] },
  //         },
  //       },
  //       {
  //         $lookup: {
  //           from: 'customers',
  //           localField: 'customer_id',
  //           foreignField: '_id',
  //           as: 'customer',
  //         },
  //       },
  //       {
  //         $unwind: {
  //           path: '$customer',
  //           preserveNullAndEmptyArrays: true,
  //         },
  //       },
  //       {
  //         $sort: { createdAt: -1 },
  //       },
  //       {
  //         $project: {
  //           _id: 1,
  //           weight: 1,
  //           type: 1,
  //           quanity: 1,
  //           sender_address: 1,
  //           receiver_address: 1,
  //           billing_detail: 1,
  //           total_amount: 1,
  //           distance: 1,
  //           status: 1,
  //           payment_mode: 1,
  //           order_type: 1,
  //           createdAt: 1,
  //           customer: {
  //             _id: '$customer._id',
  //             name: '$customer.name',
  //             email: '$customer.email',
  //             phone: '$customer.phone',
  //             profile_pic: '$customer.profile_pic',
  //           },
  //         },
  //       },
  //     ]).exec();

  //     console.log('Total orders fetched from DB:', orders.length);

  //     const filteredOrders = orders.filter((order) => {
  //       const geo = order?.sender_address?.geo_location;
  //       console.log(`Order ${order._id} geo_location:`, geo);

  //       if (geo && !isNaN(Number(geo.lat)) && !isNaN(Number(geo.lng))) {
  //         const orderLat = Number(geo.lat);
  //         const orderLng = Number(geo.lng);
  //         const dist = this.haversine(riderLat, riderLng, orderLat, orderLng);

  //         console.log(`Order ID: ${order._id}`);
  //         console.log(`→ Rider Location: lat=${riderLat}, lng=${riderLng}`);
  //         console.log(`→ Order Location: lat=${orderLat}, lng=${orderLng}`);
  //         console.log(`→ Distance: ${dist.toFixed(2)} meters\n`);

  //         order.distanceFromRider = dist;
  //         return dist <= radiusInMeters;
  //       }

  //       console.log(
  //         `Order ${order._id} skipped due to missing or invalid geo location`,
  //       );
  //       return false;
  //     });

  //     console.log('Orders after filtering by distance:', filteredOrders.length);
  //     return filteredOrders;
  //   } catch (error) {
  //     console.error('Error in pendingOrderOfRiderList:', error);
  //     throw new Error('Something went wrong while fetching orders');
  //   }
  // }
  async pendingOrderOfRiderList(rider_id: string) {
    try {
      const rider = await this.riderModel.findById(rider_id).lean();

      if (!rider?.is_online) {
        console.log('❌ Rider is offline. No notifications will be shown.');
        return [];
      }

      if (!rider?.current_location) {
        throw new Error('❌ Rider location not found');
      }

      const riderLng = Number(rider.current_location.lng);
      const riderLat = Number(rider.current_location.lat);
      const radiusInMeters = 10000;

      if (isNaN(riderLat) || isNaN(riderLng)) {
        throw new Error('❌ Invalid rider coordinates');
      }

      console.log('📍 Rider location:', { riderLat, riderLng });

      // ---------------------- START: Parcel & Ride Orders ----------------------
      const rideParcelOrders = await this.Order.aggregate([
        {
          $match: {
            status: { $in: ['find-rider'] },
            rejected_by_riders: { $nin: [rider_id] },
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
        { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
        { $sort: { createdAt: -1 } },
        {
          $project: {
            _id: 1,
            type: 1,
            sender_address: 1,
            receiver_address: 1,
            total_amount: 1,
            status: 1,
            order_type: 1,
            createdAt: 1,
            customer: {
              _id: '$customer._id',
              name: '$customer.name',
              phone: '$customer.phone',
            },
          },
        },
      ]).exec();

      console.log('📦 Parcel/Ride orders fetched:', rideParcelOrders.length);

      const filteredRideParcelOrders = rideParcelOrders
        .map((order) => {
          const geo = order?.sender_address?.geo_location;
          if (geo && !isNaN(Number(geo.lat)) && !isNaN(Number(geo.lng))) {
            const dist = this.haversine(
              riderLat,
              riderLng,
              Number(geo.lat),
              Number(geo.lng),
            );
            if (dist <= radiusInMeters) {
              return {
                ...order,
                distanceFromRider: dist,
                order_source: 'parcel_ride',
              };
            }
          }
          return null;
        })
        .filter((order) => order !== null);

      console.log(
        '📦 Parcel/Ride orders within radius:',
        filteredRideParcelOrders.length,
      );

      // ---------------------- START: Food Orders -----------------------
      const rawFoodOrders = await this.foodOrderModel
        .find({
          rider_id: null,
          status: { $in: ['packing_processing', 'ready_to_pickup'] },
          rejected_by_riders: { $nin: [rider_id] },
        })
        .populate('customer_id restaurant_id')
        .lean();

      //   console.log('🍽️ Food orders fetched:', rawFoodOrders.length);

      const restaurantCache = new Map<string, any>();
      const getRestaurant = async (id: string) => {
        if (restaurantCache.has(id)) return restaurantCache.get(id);
        const restaurant = await this.restaurantModel.findById(id).lean();
        restaurantCache.set(id, restaurant);
        return restaurant;
      };

      const filteredFoodOrders = await Promise.all(
        rawFoodOrders.map(async (order) => {
          try {
            const restaurant = await getRestaurant(order.restaurant_id);
            const customerData = await this.customerModel
              .findById(order.customer_id)
              .lean();
            const coords = restaurant?.location?.coordinates;
            if (
              Array.isArray(coords) &&
              coords.length === 2 &&
              !isNaN(coords[0]) &&
              !isNaN(coords[1])
            ) {
              const [lng, lat] = coords;
              const dist = this.haversine(riderLat, riderLng, lat, lng);
              if (dist <= radiusInMeters) {
                // 🆕 START: Calculate distance from restaurant to customer
                const restaurantToCustomerDist = (() => {
                  const custGeo = order.delivery_address?.geo_location;
                  if (
                    custGeo &&
                    !isNaN(Number(custGeo.lat)) &&
                    !isNaN(Number(custGeo.lng))
                  ) {
                    const dist = this.haversine(
                      lat,
                      lng,
                      Number(custGeo.lat),
                      Number(custGeo.lng),
                    );
                    // console.log(
                    //   `📦 Order ${order._id} - Restaurant to Customer Distance (km):`,
                    //   (dist / 1000).toFixed(2),
                    // );
                    return dist;
                  }
                  // console.log(
                  //   `⚠️ Order ${order._id} - Missing or invalid customer coordinates`,
                  // );
                  return null;
                })();
                // 🆕 END

                return {
                  _id: order._id,
                  type: 'food',
                  total_amount: order.total_amount,
                  status: order.status,
                  // createdAt: order.createdAt,
                  order_type: 'food',
                  distanceFromRider: +(dist / 1000).toFixed(2),
                  // 🆕 START: Added distance in kilometers
                  riderToRestaurantDistanceKm: +(dist / 1000).toFixed(2),
                  restaurantToCustomerDistanceKm: restaurantToCustomerDist
                    ? +(restaurantToCustomerDist / 1000).toFixed(2)
                    : 0.0,
                  totalRiderRestaurantCustomerKm: +(
                    dist / 1000 +
                    (restaurantToCustomerDist
                      ? restaurantToCustomerDist / 1000
                      : 0)
                  ).toFixed(2),
                  // 🆕 END
                  receiver_address: order.delivery_address || null,
                  sender_address: {
                    note: 'Restaurant Details',
                    name: restaurant.name ?? '',
                    phone: restaurant.phone ?? '',
                    address: restaurant.address ?? '',
                    geo_location: {
                      lat: lat ?? null,
                      lng: lng ?? null,
                    },
                  },
                  // 🆕 START: Include full customer info
                  customer: {
                    _id: customerData?._id ?? null,
                    name: customerData?.name ?? '',
                    email: customerData?.email ?? '',
                    phone: customerData?.phone ?? '',
                    profile_pic: customerData?.profile_pic ?? '',
                  },
                  // 🆕 END
                  restaurant: {
                    _id: restaurant._id ?? null,
                    name: restaurant.name ?? '',
                    phone: restaurant.phone ?? '',
                    address: restaurant.address ?? '',
                    geo_location: coords,
                    logo: restaurant.banner ?? '',
                  },

                  // 🆕 START: Added billing_detail with full breakdown
                  billing_detail: {
                    delivery_fee: 0,
                    discount: order.coupon_amount ?? 0,
                    distance_fee: 0,
                    gst_fee: order.tax_amount ?? 0,
                    platform_fee: 1.5,
                    item_sub_total_amount: order.item_sub_total_amount ?? 0,
                    after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
                    total_amount: order.total_amount ?? 0,
                    coupon_code: order.coupon_code ?? '',
                    coupon_amount: order.coupon_amount ?? 0,
                    packing_fee: order.packing_fee ?? 0,
                    payment_method_id: order.payment_method_id ?? '',
                    amount_recived: order.amount_recived ?? 0,
                    transaction_id: order.transaction_id ?? '',
                  },
                  // 🆕 END

                  order_source: 'food',
                };
              }
            }

            // console.warn(
            //   `⚠️ Skipping food order ${order._id} due to invalid or missing coordinates`,
            // );
            return null;
          } catch (err) {
            console.error(
              `⚠️ Error processing food order ${order._id}:`,
              err.message,
            );
            return null;
          }
        }),
      );

      const foodOrders = filteredFoodOrders.filter((order) => order !== null);
      console.log('🍽️ Food orders within radius:', foodOrders.length);

      // ---------------------- COMBINE AND RETURN ----------------------
      return [...filteredRideParcelOrders, ...foodOrders];
    } catch (error) {
      console.error('❌ Error in pendingOrderOfRiderList:', error);
      throw new Error('Something went wrong while fetching rider orders');
    }
  }

  /******Incomplete orders for customer****** */
  async pendingOrderOfCustomrList(user_id, body) {
    if (body.type == 'parcel') {
      return await this.Order.aggregate([
        {
          $match: {
            customer_id: new mongoose.Types.ObjectId(user_id),
            status: { $in: ['pending', 'find-rider', 'accepted'] },
            order_type: 'parcel',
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
          $lookup: {
            from: 'riders',
            localField: 'rider_id',
            foreignField: '_id',
            as: 'rider',
          },
        },
        {
          $sort: { createdAt: -1 }, // Sort by createdAt field in descending order
        },
        {
          $limit: 1, // Limit to the latest order only
        },

        {
          $project: {
            _id: 1,
            weight: 1,
            type: 1,
            quanity: 1,
            sender_address: 1,
            receiver_address: 1,
            billing_detail: 1,
            total_amount: 1,
            distance: 1,
            status: 1,
            payment_mode: 1,
            parcel_otp: 1,
            order_type: 1,
            secure: 1,
            rating_to_rider: 1,
            rating_review: 1,
            customer: { $arrayElemAt: ['$customer', 0] },
            rider: { $arrayElemAt: ['$rider', 0] },
          },
        },

        {
          $project: {
            _id: 1,
            weight: 1,
            type: 1,
            quanity: 1,
            sender_address: 1,
            receiver_address: 1,
            billing_detail: 1,
            total_amount: 1,
            distance: 1,
            status: 1,
            payment_mode: 1,
            order_type: 1,
            parcel_otp: 1,
            rating_to_rider: 1,
            rating_review: 1,
            customer: {
              _id: '$customer._id',
              name: '$customer.name',
              email: '$customer.email',
              phone: '$customer.phone',
              profile_pic: '$customer.profile_pic',
              geo_location: '$customer.current_location',
            },
            rider: {
              _id: '$rider._id',
              name: '$rider.name',
              email: '$rider.email',
              phone: '$rider.phone',
              geo_location: '$rider.current_location',
              profile_pic: '$rider.profile_pic',
              vehicle_info: '$rider.vehicle_info',
              average_rating: '$rider.average_rating',
              review_count: '$rider.review_count',
            },
          },
        },
        {
          $sort: {
            createdAt: -1, // Sort by createdAt in descending order
          },
        },
      ]);
    }
    if (body.type == 'ride') {
      return await this.Order.aggregate([
        {
          $match: {
            customer_id: new mongoose.Types.ObjectId(user_id),
            status: {
              $in: [
                'pending',
                'find-rider',
                'accepted',
                'arrive_to_pick',
                'picked',
              ],
            },
            order_type: 'ride',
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
          $lookup: {
            from: 'riders',
            localField: 'rider_id',
            foreignField: '_id',
            as: 'rider',
          },
        },
        {
          $sort: { createdAt: -1 }, // Sort by createdAt field in descending order
        },
        {
          $limit: 1, // Limit to the latest order only
        },

        {
          $project: {
            _id: 1,
            weight: 1,
            type: 1,
            quanity: 1,
            sender_address: 1,
            receiver_address: 1,
            billing_detail: 1,
            total_amount: 1,
            distance: 1,
            status: 1,
            payment_mode: 1,
            parcel_otp: 1,
            order_type: 1,
            secure: 1,
            rating_to_rider: 1,
            rating_review: 1,
            customer: { $arrayElemAt: ['$customer', 0] },
            rider: { $arrayElemAt: ['$rider', 0] },
          },
        },

        {
          $project: {
            _id: 1,
            weight: 1,
            type: 1,
            quanity: 1,
            sender_address: 1,
            receiver_address: 1,
            billing_detail: 1,
            total_amount: 1,
            distance: 1,
            status: 1,
            payment_mode: 1,
            order_type: 1,
            parcel_otp: 1,
            rating_to_rider: 1,
            rating_review: 1,
            customer: {
              _id: '$customer._id',
              name: '$customer.name',
              email: '$customer.email',
              phone: '$customer.phone',
              profile_pic: '$customer.profile_pic',
              geo_location: '$customer.current_location',
            },
            rider: {
              _id: '$rider._id',
              name: '$rider.name',
              email: '$rider.email',
              phone: '$rider.phone',
              geo_location: '$rider.current_location',
              profile_pic: '$rider.profile_pic',
              vehicle_info: '$rider.vehicle_info',
              average_rating: '$rider.average_rating',
              review_count: '$rider.review_count',
            },
          },
        },
        {
          $sort: {
            createdAt: -1, // Sort by createdAt in descending order
          },
        },
      ]);
    }
  }
  // async recentPendingOrderOfRider(user_id) {
  //   let data = await this.Order.aggregate([
  //     {
  //       $match: {
  //         rider_id: new mongoose.Types.ObjectId(user_id),
  //         status: {
  //           $in: [
  //             'accepted',
  //             'picked',
  //             'arrive_to_pick',
  //             'arrived_to_destination',
  //           ],
  //         },
  //       },
  //     },
  //     {
  //       $sort: { createdAt: -1 }, // Sort orders by createdAt in descending order
  //     },
  //     {
  //       $limit: 1, // Limit to only the latest order
  //     },
  //     {
  //       $lookup: {
  //         from: 'riders',
  //         localField: 'rider_id',
  //         foreignField: '_id',
  //         as: 'rider',
  //       },
  //     },
  //     {
  //       $lookup: {
  //         from: 'customers',
  //         localField: 'customer_id',
  //         foreignField: '_id',
  //         as: 'customer',
  //       },
  //     },
  //     {
  //       $unwind: {
  //         path: '$rider',
  //         preserveNullAndEmptyArrays: true, // Optional: keep parcels with no matching riders
  //       },
  //     },
  //     {
  //       $unwind: {
  //         path: '$customer',
  //         preserveNullAndEmptyArrays: true, // Optional: keep parcels with no matching riders
  //       },
  //     },
  //     {
  //       $project: {
  //         _id: 1,
  //         customer_id: 1,
  //         rider_id: 1,
  //         sender_address: 1,
  //         receiver_address: 1,
  //         billing_detail: 1,
  //         weight: 1,
  //         type: 1,
  //         order_type: 1,
  //         payment_mode: 1,
  //         status: 1,
  //         total_amount: 1,
  //         distance: 1,
  //         parcel_otp: 1,
  //         secure: 1,
  //         rating_to_rider: 1,
  //         rider: {
  //           _id: '$rider._id',
  //           name: '$rider.name',
  //           email: '$rider.email',
  //           phone: '$rider.phone',
  //           availability_status: '$rider.availability_status',
  //           profile_pic: '$rider.profile_pic',
  //           average_rating: '$rider.average_rating',
  //           review_count: '$rider.review_count',
  //         },
  //         customer: {
  //           _id: '$customer._id',
  //           name: '$customer.name',
  //           email: '$customer.email',
  //           phone: '$customer.phone',
  //           profile_pic: '$customer.profile_pic',
  //         },
  //       },
  //     },
  //   ]);

  //   return data ? data[0] : null;
  // }

  async recentPendingOrderOfRider(user_id) {
    const riderObjectId = new mongoose.Types.ObjectId(user_id);
    console.log('🔍 Checking active orders for rider:', user_id);

    // --------------------- 1. Check for Parcel/Ride Order ---------------------
    const parcelRideOrder = await this.Order.aggregate([
      {
        $match: {
          rider_id: riderObjectId,
          status: {
            $in: [
              'accepted',
              'picked',
              'arrive_to_pick',
              'arrived_to_destination',
            ],
          },
        },
      },
      { $sort: { createdAt: -1 } },
      { $limit: 1 },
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
      { $unwind: { path: '$rider', preserveNullAndEmptyArrays: true } },
      { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          order_type: 1,
          customer_id: 1,
          rider_id: 1,
          sender_address: 1,
          receiver_address: 1,
          billing_detail: 1,
          weight: 1,
          type: 1,
          payment_mode: 1,
          status: 1,
          total_amount: 1,
          distance: 1,
          parcel_otp: 1,
          secure: 1,
          rating_to_rider: 1,
          createdAt: 1,
          rider: {
            _id: '$rider._id',
            name: '$rider.name',
            phone: '$rider.phone',
            profile_pic: '$rider.profile_pic',
            availability_status: '$rider.availability_status',
            average_rating: '$rider.average_rating',
            review_count: '$rider.review_count',
          },
          customer: {
            _id: '$customer._id',
            name: '$customer.name',
            phone: '$customer.phone',
            email: '$customer.email',
            profile_pic: '$customer.profile_pic',
          },
        },
      },
    ]);

    if (parcelRideOrder.length > 0) {
      console.log('✅ Parcel/Ride order found:', parcelRideOrder[0]._id);
      return parcelRideOrder[0];
    }

    console.log('⚠️ No parcel/ride order. Checking food orders...');

    // --------------------- 2. Fallback: Food Order ---------------------
    const foodOrder = await this.foodOrderModel
      .findOne({
        rider_id: user_id,
        status: { $in: ['packing_processing', 'ready_to_pickup', 'picked'] },
        // rejected_by_riders: { $nin: [user_id] },
      })
      .populate('customer_id')
      .populate('restaurant_id')
      .sort({ createdAt: -1 })
      .select('+createdAt') // Ensure createdAt is included
      .lean();

    if (foodOrder) {
      console.log('🍽️ Food order found:', foodOrder._id);

      //const customer = foodOrder.customer_id || {};
      const customer = await this.customerModel.findOne({
        _id: foodOrder.customer_id,
      });

      const restaurant = await this.restaurantModel.findOne({
        _id: foodOrder.restaurant_id,
      });

      const rider = await this.riderModel.findOne({ _id: foodOrder.rider_id });

      let lat: number | null = null;
      let lng: number | null = null;

      if (
        Array.isArray(restaurant.location.coordinates) &&
        Array.isArray(restaurant.location.coordinates) &&
        (restaurant.location.coordinates as any[]).length === 2
      ) {
        [lng, lat] = restaurant.location.coordinates as unknown as [
          number,
          number,
        ];
      }

      // 🆕 START: Distance calculation
      let riderLat = null;
      let riderLng = null;
      let riderToRestaurantKm = 0;
      let restaurantToCustomerKm = 0;
      let totalDistanceKm = 0;

      if (rider?.current_location?.lat && rider?.current_location?.lng) {
        riderLat = Number(rider.current_location.lat);
        riderLng = Number(rider.current_location.lng);

        if (
          !isNaN(riderLat) &&
          !isNaN(riderLng) &&
          !isNaN(lat) &&
          !isNaN(lng)
        ) {
          const haversine = this.haversine(riderLat, riderLng, lat, lng);
          riderToRestaurantKm = +(haversine / 1000).toFixed(2);
        }

        const custGeo = foodOrder.delivery_address?.geo_location;
        if (
          custGeo &&
          !isNaN(Number(custGeo.lat)) &&
          !isNaN(Number(custGeo.lng))
        ) {
          const haversine = this.haversine(
            lat,
            lng,
            Number(custGeo.lat),
            Number(custGeo.lng),
          );
          restaurantToCustomerKm = +(haversine / 1000).toFixed(2);
        }

        totalDistanceKm = +(
          riderToRestaurantKm + restaurantToCustomerKm
        ).toFixed(2);
      }
      // 🆕 END

      const sender_address = {
        note: 'Restaurant Details',
        name: restaurant.name ?? '',
        phone: restaurant.phone ?? '',
        address: restaurant.address ?? '',
        geo_location: {
          lat: lat ?? null,
          lng: lng ?? null,
        },
      };

      return {
        _id: foodOrder._id,
        order_type: 'food',
        status: foodOrder.status,
        total_amount: foodOrder.total_amount,
        payment_mode: foodOrder.payment_method_id,
        parcel_otp: null,
        secure: false,
        rider_id: user_id,
        customer_id: customer._id ?? null,
        // ✅ Set restaurant info as sender_address
        sender_address: sender_address,
        // ✅ Delivery address as receiver
        receiver_address: foodOrder.delivery_address || null,
        //  createdAt: foodOrder.createdAt,

        rider: {
          _id: rider._id,
          phone: rider.phone,
          email: rider.email,
          name: rider.name,
          date_of_birth: rider.date_of_birth,
          gender: rider.gender,
          is_online: rider.is_online,
          current_location: rider.current_location,
          profile_pic: rider.profile_pic ?? '',
          vehicle_type: rider.vehicle_type,
          vehicle_number: rider.vehicle_number,
          is_profile_completed: rider.is_profile_completed,
          vehicle_info: rider.vehicle_info,
          vehicle_license: rider.vehicle_license,
          rc: rider.rc,
          aadhar: rider.aadhar,
          pan: rider.pan,
          vehicle_insurance: rider.vehicle_insurance,
          pcc: rider.pcc,
          bank_detail: rider.bank_detail,
          isDeleted: rider.isDeleted,
          isVerified: rider.isVerified,
          review_count: rider.review_count,
          average_rating: rider.average_rating,
        },

        customer: {
          _id: customer._id ?? null,
          name: customer.name ?? '',
          email: customer.email ?? '',
          phone: customer.phone ?? '',
          profile_pic: customer.profile_pic ?? '',
        },

        restaurant: {
          _id: restaurant._id ?? null,
          name: restaurant.name ?? '',
          phone: restaurant.phone ?? '',
          address: restaurant.address ?? '',
          geo_location: restaurant.location?.coordinates ?? [],
          logo: restaurant.banner ?? '',
        },
        // 🆕 START: Distance breakdown
        riderToRestaurantDistanceKm: riderToRestaurantKm,
        restaurantToCustomerDistanceKm: restaurantToCustomerKm,
        totalRiderRestaurantCustomerKm: totalDistanceKm,
        // 🆕 END

        // 🆕 START: Billing detail
        billing_detail: {
          delivery_fee: 10,
          discount: foodOrder.coupon_amount ?? 0,
          distance_fee: 51,
          gst_fee: foodOrder.tax_amount ?? 0,
          platform_fee: 1.5,
          item_sub_total_amount: foodOrder.item_sub_total_amount ?? 0,
          after_discount_sub_amt: foodOrder.after_discount_sub_amt ?? 0,
          total_amount: foodOrder.total_amount ?? 0,
          coupon_code: foodOrder.coupon_code ?? '',
          coupon_amount: foodOrder.coupon_amount ?? 0,
          packing_fee: foodOrder.packing_fee ?? 0,
          payment_method_id: foodOrder.payment_method_id ?? '',
          amount_recived: foodOrder.amount_recived ?? 0,
          transaction_id: foodOrder.transaction_id ?? '',
        },
        // 🆕 END
      };
    }

    console.log('❌ No active food order found.');
    return null;
  }

  /***  Order Cancelled by customer/rider/Multiple Riders ****/
  // async cancelOrder(body) {
  //   try {
  //     if (body.user_type == 'customer') {
  //       let data = await this.Order.findOneAndUpdate(
  //         {
  //           _id: new mongoose.Types.ObjectId(body.order_id),
  //           customer_id: new mongoose.Types.ObjectId(body.user_id),
  //           status: { $ne: 'cancelled' },
  //         },
  //         {
  //           $set: {
  //             customer_cancel_order: 'true',
  //             status: 'cancelled',
  //           },
  //         },
  //         { new: true },
  //       );
  //       this.location.server.emit('remove-tracking-id', {
  //         user_id: data.rider_id,
  //         order_id: data._id,
  //       });
  //       //  console.log(data.rider_id)
  //       //          return data.rider_id

  //       let data2 = await this.riderModel.findOneAndUpdate(
  //         { _id: new mongoose.Types.ObjectId(data.rider_id.toString()) },
  //         {
  //           $set: { availability_status: 'available' },
  //         },
  //       );
  //       //this.server.to(roomId).emit('message', message);
  //       let ndata: any = data;
  //       ndata.route = 'home';
  //       var message: any = {
  //         notification: {
  //           title: 'Order cancelled',
  //           body: 'Your order cancelled by user',
  //           //"notification_data":JSON.stringify(ndata)
  //         },
  //         token: data2.fcm_token,
  //         data: { notification_data: JSON.stringify(ndata), route: 'home' },
  //         android: {
  //           priority: 'high',
  //           notification: {
  //             icon: 'ic_launcher',
  //             color: '#FF5733', // Optional, sets the color of the icon
  //           },
  //         },
  //         apns: {
  //           headers: {
  //             'apns-priority': '10',
  //           },
  //           payload: {
  //             aps: {
  //               alert: {
  //                 title: 'Order cancelled',
  //                 body: 'Your order cancelled by user',
  //               },
  //               'content-available': 1,
  //             },
  //           },
  //         },
  //       };
  //       ///console.log(message)
  //       await this.firebaseRider.messaging().send(message);
  //       /// await new this.cancelledOrders({...body}).save()
  //       return data ? data : null;
  //     } else {
  //       //return body
  //       // RIDER CANCEL FLOW //////////////////////////////////////////////////
  //       let data = await this.Order.findOneAndUpdate(
  //         {
  //           _id: new mongoose.Types.ObjectId(body.order_id),
  //           //"rider_id":new mongoose.Types.ObjectId(body.user_id),
  //           //"status":{$ne:"cancelled"},
  //         },
  //         {
  //           $set: {
  //             rider_id: null,
  //             status: 'find-rider',
  //           },
  //           $addToSet: {
  //             rejected_by_riders: body.user_id, // So this rider doesn't see it again   me
  //           },
  //         },
  //         { new: true },
  //       );
  //       //return data
  //       // Make rider available again
  //       await this.riderModel.findOneAndUpdate(
  //         { _id: new mongoose.Types.ObjectId(body.user_id.toString()) },
  //         {
  //           $set: { availability_status: 'available' },
  //         },
  //       );
  //       // Remove tracking  me
  //       this.location.server.emit('remove-tracking-id', {
  //         user_id: body.user_id,
  //         order_id: data._id, // ✅ use `data`, not `order`
  //       });

  //       let data2 = await this.customerModel.findOne({
  //         _id: new mongoose.Types.ObjectId(data.customer_id.toString()),
  //       });
  //       let ndata: any = data;
  //       ndata.route = 'home';
  //       var message: any = {
  //         notification: {
  //           title: 'Order cancelled',
  //           body: 'Your order cancelled by user',
  //           //"notification_data":JSON.stringify(ndata)
  //         },
  //         token: data2.fcm_token,
  //         data: { notification_data: JSON.stringify(ndata), route: 'home' },
  //         android: {
  //           priority: 'high',
  //         },
  //         apns: {
  //           headers: {
  //             'apns-priority': '10',
  //           },
  //           payload: {
  //             aps: {
  //               alert: {
  //                 title: 'Order cancelled',
  //                 body: 'Your order cancelled by user',
  //               },
  //               'content-available': 1,
  //             },
  //           },
  //         },
  //       };
  //       this.location.server.emit('remove-tracking-id', {
  //         user_id: data.rider_id,
  //         order_id: data._id,
  //       });
  //       await this.firebaseCustomer.messaging().send(message);
  //       // await new this.cancelledOrders({...body}).save()
  //       return data ? data : null;
  //       //return body
  //     }

  //     return null;
  //   } catch (e) {
  //     console.log(e);
  //     return _500_error;
  //   }
  // }

  // async cancelOrder(body) {
  //   try {
  //     // ✅ Newly added debug log
  //     console.log('CancelOrder called with:', body);

  //     if (body.user_type == 'customer') {
  //       let data = await this.Order.findOneAndUpdate(
  //         {
  //           _id: new mongoose.Types.ObjectId(body.order_id),
  //           customer_id: new mongoose.Types.ObjectId(body.user_id),
  //           status: { $ne: 'cancelled' },
  //         },
  //         {
  //           $set: {
  //             customer_cancel_order: 'true',
  //             status: 'cancelled',
  //           },
  //         },
  //         { new: true },
  //       );

  //       // ✅ Newly added debug log
  //       console.log('Order update result (customer):', data);

  //       if (!data) {
  //         console.warn('No matching order found or already cancelled.');
  //         return null;
  //       }

  //       // Remove tracking
  //       this.location.server.emit('remove-tracking-id', {
  //         user_id: data.rider_id,
  //         order_id: data._id,
  //       });

  //       // Set rider as available
  //       let data2 = await this.riderModel.findOneAndUpdate(
  //         { _id: new mongoose.Types.ObjectId(data.rider_id.toString()) },
  //         {
  //           $set: { availability_status: 'available' },
  //         },
  //       );

  //       // ✅ Newly added debug log
  //       console.log('Rider update result:', data2);

  //       let ndata: any = data;
  //       ndata.route = 'home';

  //       var message: any = {
  //         notification: {
  //           title: 'Order cancelled',
  //           body: 'Your order cancelled by user',
  //         },
  //         token: data2.fcm_token,
  //         data: { notification_data: JSON.stringify(ndata), route: 'home' },
  //         android: {
  //           priority: 'high',
  //           notification: {
  //             icon: 'ic_launcher',
  //             color: '#FF5733',
  //           },
  //         },
  //         apns: {
  //           headers: {
  //             'apns-priority': '10',
  //           },
  //           payload: {
  //             aps: {
  //               alert: {
  //                 title: 'Order cancelled',
  //                 body: 'Your order cancelled by user',
  //               },
  //               'content-available': 1,
  //             },
  //           },
  //         },
  //       };

  //       // ✅ Newly added debug log
  //       console.log('Firebase message to rider:', message);

  //       await this.firebaseRider.messaging().send(message);
  //       return data;
  //     } else {
  //       // RIDER CANCEL FLOW
  //       let data = await this.Order.findOneAndUpdate(
  //         {
  //           _id: new mongoose.Types.ObjectId(body.order_id),
  //         },
  //         {
  //           $set: {
  //             rider_id: null,
  //             // status: 'find-rider',
  //             status: 'pending',
  //           },
  //           $addToSet: {
  //             rejected_by_riders: body.user_id,
  //           },
  //         },
  //         { new: true },
  //       );

  //       // ✅ Newly added debug log
  //       console.log('Order update result (rider):', data);

  //       if (!data) {
  //         console.warn('Order not found during rider cancel flow.');
  //         return null;
  //       }

  //       await this.riderModel.findOneAndUpdate(
  //         { _id: new mongoose.Types.ObjectId(body.user_id.toString()) },
  //         {
  //           $set: { availability_status: 'available' },
  //         },
  //       );

  //       this.location.server.emit('remove-tracking-id', {
  //         user_id: body.user_id,
  //         order_id: data._id,
  //       });

  //       let data2 = await this.customerModel.findOne({
  //         _id: new mongoose.Types.ObjectId(data.customer_id.toString()),
  //       });

  //       let ndata: any = data;
  //       ndata.route = 'home';

  //       var message: any = {
  //         notification: {
  //           title: 'Order cancelled',
  //           body: 'Your order cancelled by user',
  //         },
  //         token: data2.fcm_token,
  //         data: { notification_data: JSON.stringify(ndata), route: 'home' },
  //         android: {
  //           priority: 'high',
  //         },
  //         apns: {
  //           headers: {
  //             'apns-priority': '10',
  //           },
  //           payload: {
  //             aps: {
  //               alert: {
  //                 title: 'Order cancelled',
  //                 body: 'Your order cancelled by user',
  //               },
  //               'content-available': 1,
  //             },
  //           },
  //         },
  //       };

  //       // ✅ Newly added debug log
  //       console.log('Firebase message to customer:', message);

  //       await this.firebaseCustomer.messaging().send(message);
  //       return data;
  //     }
  //   } catch (e) {
  //     // ✅ Newly added error logging
  //     console.error('cancelOrder service error:', e);
  //     return {
  //       statusCode: 500,
  //       status: 'error',
  //       message: e.message || 'Unexpected error',
  //     };
  //   }
  // }

  async cancelOrder(body) {
    try {
      console.log('CancelOrder called with:', body);

      if (body.user_type === 'customer') {
        let data = await this.Order.findOneAndUpdate(
          {
            _id: new mongoose.Types.ObjectId(body.order_id),
            customer_id: new mongoose.Types.ObjectId(body.user_id),
          },
          {
            $set: {
              customer_cancel_order: 'true',
              status: 'cancelled',
            },
          },
          { new: true },
        );

        console.log('Order update result (customer):', data);
        if (!data) {
          console.warn('No matching order found or already cancelled.');
          return null;
        }

        this.location.server.emit('remove-tracking-id', {
          user_id: data.rider_id,
          order_id: data._id,
        });

        // ✅ If rider_id is not null — Notify the rider
        if (data.rider_id) {
          let data2 = await this.riderModel.findOneAndUpdate(
            { _id: new mongoose.Types.ObjectId(data.rider_id.toString()) },
            { $set: { availability_status: 'available' } },
          );

          console.log('Rider update result:', data2);

          let ndata: any = data;
          ndata.route = 'home';

          const message: any = {
            notification: {
              title: 'Order cancelled',
              body: 'Your order was cancelled by the customer',
            },
            token: data2.fcm_token,
            data: { notification_data: JSON.stringify(ndata), route: 'home' },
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
                  alert: {
                    title: 'Order cancelled',
                    body: 'Your order was cancelled by the customer',
                  },
                  'content-available': 1,
                },
              },
            },
          };

          console.log('Firebase message to rider:', message);
          await this.firebaseRider.messaging().send(message);
        } else {
          // ✅ If rider_id is null — Find nearby riders and notify them
          const orderData = await this.Order.findById(data._id).lean();
          const senderLocation = orderData?.sender_address?.geo_location;

          if (!senderLocation) {
            console.log(
              '⚠️ No sender location available. Skipping rider notifications.',
            );
            return data;
          }

          const haversine = (lat1, lon1, lat2, lon2) => {
            const R = 6371000; // meters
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

          const onlineRiders = await this.riderModel.find({
            is_online: true,
            availability_status: 'available',
            is_deleted: false,
            fcm_token: { $ne: null },
            'current_location.lat': { $ne: null },
            'current_location.lng': { $ne: null },
          });

          const radiusInMeters = 10000; // 10 km
          const nearbyRiders = onlineRiders.filter((rider) => {
            const rLat = Number(rider.current_location.lat);
            const rLng = Number(rider.current_location.lng);
            const sLat = Number(senderLocation.lat);
            const sLng = Number(senderLocation.lng);

            if ([rLat, rLng, sLat, sLng].some((v) => isNaN(v))) return false;
            const distance = haversine(sLat, sLng, rLat, rLng);
            return distance <= radiusInMeters;
          });

          const getNotificationContent = (orderType) => {
            switch (orderType) {
              case 'parcel':
                return {
                  title: '📦 Parcel Order Cancelled by Customer',
                  body: 'A nearby parcel order was cancelled by the customer.',
                };
              case 'ride':
                return {
                  title: '🚕 Ride Request Cancelled by Customer',
                  body: 'A ride request was cancelled by the customer.',
                };
              default:
                return {
                  title: '📢 Order Cancelled by Customer',
                  body: 'A nearby order was cancelled by the customer.',
                };
            }
          };

          const { title, body } = getNotificationContent(orderData.order_type);

          for (const rider of nearbyRiders) {
            const message = {
              notification: { title, body },
              token: rider.fcm_token,
              data: {
                notification_data: JSON.stringify(orderData),
                route: 'home',
              },
              android: {
                priority: 'high',
                notification: { icon: 'ic_launcher', color: '#FF5733' },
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
              console.log('📤 Sending FCM to rider:', message);
              await this.firebaseRider.messaging().send(message);
              console.log(`✅ Notification sent to rider ${rider._id}`);
            } catch (err) {
              console.error(`❌ Error for rider ${rider._id}:`, err.message);
              if (err.code === 'messaging/registration-token-not-registered') {
                await this.riderModel.findByIdAndUpdate(rider._id, {
                  $unset: { fcm_token: '' },
                });
                console.log(
                  `🧹 Removed invalid FCM token for rider ${rider._id}`,
                );
              }
            }
          }
        }

        return data;
      } else {
        // ✅ Rider cancellation flow
        let data = await this.Order.findOneAndUpdate(
          {
            _id: new mongoose.Types.ObjectId(body.order_id),
          },
          {
            $set: {
              rider_id: null,
              status: 'pending',
            },
            $addToSet: {
              rejected_by_riders: body.user_id,
            },
          },
          { new: true },
        );

        console.log('Order update result (rider):', data);
        if (!data) {
          console.warn('Order not found during rider cancel flow.');
          return null;
        }

        await this.riderModel.findOneAndUpdate(
          { _id: new mongoose.Types.ObjectId(body.user_id.toString()) },
          { $set: { availability_status: 'available' } },
        );

        this.location.server.emit('remove-tracking-id', {
          user_id: body.user_id,
          order_id: data._id,
        });

        let data2 = await this.customerModel.findOne({
          _id: new mongoose.Types.ObjectId(data.customer_id.toString()),
        });

        let ndata: any = data;
        ndata.route = 'home';

        const message: any = {
          notification: {
            title: 'Order cancelled',
            body: 'Your order was cancelled by the rider',
          },
          token: data2.fcm_token,
          data: { notification_data: JSON.stringify(ndata), route: 'home' },
          android: { priority: 'high' },
          apns: {
            headers: { 'apns-priority': '10' },
            payload: {
              aps: {
                alert: {
                  title: 'Order cancelled',
                  body: 'Your order was cancelled by the rider',
                },
                'content-available': 1,
              },
            },
          },
        };

        console.log('Firebase message to customer:', message);
        await this.firebaseCustomer.messaging().send(message);

        return data;
      }
    } catch (e) {
      console.error('cancelOrder service error:', e);
      return {
        statusCode: 500,
        status: 'error',
        message: e.message || 'Unexpected error',
      };
    }
  }

  /*****One Order Cancelled By Multiple Riders******/
  async OrderCancelledByRiders(body) {
    await new this.cancelledOrders({ ...body }).save();
    if (body.user_type == 'rider') {
      await this.riderModel.findByIdAndUpdate(
        { _id: new mongoose.Types.ObjectId(body.user_id) },
        {
          $set: { availability_status: 'available' },
        },
      );
    }
  }
}
