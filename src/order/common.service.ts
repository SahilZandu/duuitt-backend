import { Injectable, Inject } from '@nestjs/common';
import { Order } from './schema/order.schema';
import { CancelledOrders } from './schema/cancelledorders.schema';
import { Rider } from 'src/riders/entities/rider.schema';
import { Customer } from 'src/customer/schemas/customer.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { _500_error } from 'src/common/utilities/500';
import { LocationGateway } from 'src/common/utilities/locationGateway';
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
    let data = await this.Order.aggregate([
      {
        $match: { status: { $in: ['picked', 'arrived_to_destination'] } },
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
  // async pendingOrderOfRiderList(rider_id) {

  //   const orders =  await this.Order.aggregate([
  //     {
  //       $match: {
  //         status: { $in: ['find-rider'] },
  //         rejected_by_riders: { $nin: [rider_id] },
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
  //       $sort: { createdAt: -1 }, // Sort by createdAt field in descending order
  //     },

  //     {
  //       $project: {
  //         _id: 1,
  //         weight: 1,
  //         quanity: 1,
  //         sender_address: 1,
  //         receiver_address: 1,
  //         billing_detail: 1,
  //         total_amount: 1,
  //         distance: 1,
  //         status: 1,
  //         payment_mode: 1,
  //         order_type: 1,
  //         secure: 1,
  //         createdAt: 1,
  //         customer: { $arrayElemAt: ['$customer', 0] },
  //       },
  //     },

  //     {
  //       $project: {
  //         _id: 1,
  //         weight: 1,
  //         type: 1,
  //         quanity: 1,
  //         sender_address: 1,
  //         receiver_address: 1,
  //         billing_detail: 1,
  //         total_amount: 1,
  //         distance: 1,
  //         status: 1,
  //         payment_mode: 1,
  //         order_type: 1,
  //         createdAt: 1,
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

  // }
  async pendingOrderOfRiderList(rider_id) {
    const currentTime = new Date(); // Get the current system time

    const orders = await this.Order.aggregate([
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
      // 🔥 Unwind to flatten customer array to a single object
      {
        $unwind: {
          path: '$customer',
          preserveNullAndEmptyArrays: true, // Optional: keep the order even if customer not found
        },
      },
      { $sort: { createdAt: -1 } }, // Sort by latest createdAt
      {
        $addFields: {
          currentTimestamp: {
            $add: ['$createdAt', { $subtract: [currentTime, '$createdAt'] }],
          },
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
          createdAt: 1,
          currentTimestamp: 1,
          customer: {
            _id: '$customer._id',
            name: '$customer.name',
            email: '$customer.email',
            phone: '$customer.phone',
            profile_pic: '$customer.profile_pic',
          },
        },
      },
    ]).exec();

    return orders;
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
  async recentPendingOrderOfRider(user_id) {
    let data = await this.Order.aggregate([
      {
        $match: {
          rider_id: new mongoose.Types.ObjectId(user_id),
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
      {
        $sort: { createdAt: -1 }, // Sort orders by createdAt in descending order
      },
      {
        $limit: 1, // Limit to only the latest order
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
          rider: {
            _id: '$rider._id',
            name: '$rider.name',
            email: '$rider.email',
            phone: '$rider.phone',
            availability_status: '$rider.availability_status',
            profile_pic: '$rider.profile_pic',
          },
          customer: {
            _id: '$customer._id',
            name: '$customer.name',
            email: '$customer.email',
            phone: '$customer.phone',
            profile_pic: '$customer.profile_pic',
          },
        },
      },
    ]);

    return data ? data[0] : null;
  }

  /***  Order Cancelled by customer/rider/Multiple Riders ****/
  async cancelOrder(body) {
    try {
      if (body.user_type == 'customer') {
        let data = await this.Order.findOneAndUpdate(
          {
            _id: new mongoose.Types.ObjectId(body.order_id),
            customer_id: new mongoose.Types.ObjectId(body.user_id),
            status: { $ne: 'cancelled' },
          },
          {
            $set: {
              customer_cancel_order: 'true',
              status: 'cancelled',
            },
          },
          { new: true },
        );
        this.location.server.emit('remove-tracking-id', {
          user_id: data.rider_id,
          order_id: data._id,
        });
        //  console.log(data.rider_id)
        //          return data.rider_id

        let data2 = await this.riderModel.findOneAndUpdate(
          { _id: new mongoose.Types.ObjectId(data.rider_id.toString()) },
          {
            $set: { availability_status: 'available' },
          },
        );
        //this.server.to(roomId).emit('message', message);
        let ndata: any = data;
        ndata.route = 'home';
        var message: any = {
          notification: {
            title: 'Order cancelled',
            body: 'Your order cancelled by user',
            //"notification_data":JSON.stringify(ndata)
          },
          token: data2.fcm_token,
          data: { notification_data: JSON.stringify(ndata), route: 'home' },
          android: {
            priority: 'high',
            notification: {
              icon: 'ic_launcher',
              color: '#FF5733', // Optional, sets the color of the icon
            },
          },
          apns: {
            headers: {
              'apns-priority': '10',
            },
            payload: {
              aps: {
                alert: {
                  title: 'Order cancelled',
                  body: 'Your order cancelled by user',
                },
                'content-available': 1,
              },
            },
          },
        };
        ///console.log(message)
        await this.firebaseRider.messaging().send(message);
        /// await new this.cancelledOrders({...body}).save()
        return data ? data : null;
      } else {
        //return body
        // RIDER CANCEL FLOW //////////////////////////////////////////////////
        let data = await this.Order.findOneAndUpdate(
          {
            _id: new mongoose.Types.ObjectId(body.order_id),
            //"rider_id":new mongoose.Types.ObjectId(body.user_id),
            //"status":{$ne:"cancelled"},
          },
          {
            $set: {
              rider_id: null,
              status: 'find-rider',
            },
            $addToSet: {
              rejected_by_riders: body.user_id, // So this rider doesn't see it again   me
            },
          },
          { new: true },
        );
        //return data
        // Make rider available again
        await this.riderModel.findOneAndUpdate(
          { _id: new mongoose.Types.ObjectId(body.user_id.toString()) },
          {
            $set: { availability_status: 'available' },
          },
        );
        // Remove tracking  me
        this.location.server.emit('remove-tracking-id', {
          user_id: body.user_id,
          order_id: data._id, // ✅ use `data`, not `order`
        });

        let data2 = await this.customerModel.findOne({
          _id: new mongoose.Types.ObjectId(data.customer_id.toString()),
        });
        let ndata: any = data;
        ndata.route = 'home';
        var message: any = {
          notification: {
            title: 'Order cancelled',
            body: 'Your order cancelled by user',
            //"notification_data":JSON.stringify(ndata)
          },
          token: data2.fcm_token,
          data: { notification_data: JSON.stringify(ndata), route: 'home' },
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
                  title: 'Order cancelled',
                  body: 'Your order cancelled by user',
                },
                'content-available': 1,
              },
            },
          },
        };
        this.location.server.emit('remove-tracking-id', {
          user_id: data.rider_id,
          order_id: data._id,
        });
        await this.firebaseCustomer.messaging().send(message);
        // await new this.cancelledOrders({...body}).save()
        return data ? data : null;
        //return body
      }

      return null;
    } catch (e) {
      console.log(e);
      return _500_error;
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
