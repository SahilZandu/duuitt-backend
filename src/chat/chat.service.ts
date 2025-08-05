import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ChatMessageModel, ChatMessage } from './schemas/chat.schema';
import { Order } from 'src/order/schema/order.schema';
import { ChatGateway } from './chat.gateway'; // Import the gateway
import { Inject, forwardRef } from '@nestjs/common';
import { Customer } from 'src/customer/schemas/customer.schema';
import { Rider } from 'src/riders/entities/rider.schema';
import { FoodOrder } from 'src/food/food-order/entities/food-order.entity';

@Injectable()
export class ChatService {
  constructor(
    @InjectModel(ChatMessageModel.modelName)
    private chatModel: Model<ChatMessage>, // Use the model
    @Inject('FIREBASE_CUSTOMER') private readonly firebaseCustomer,
    @Inject('FIREBASE_RIDER') private readonly firebaseRider,
    @InjectModel('Order') private readonly Order: Model<Order>,
    @InjectModel('Customer') private readonly customerModel: Model<Customer>,
    @InjectModel('Rider') private readonly riderModel: Model<Rider>,
    @InjectModel('FoodOrder') private readonly foodOrderModel: Model<FoodOrder>,
    @Inject(forwardRef(() => ChatGateway))
    private readonly chatGateway: ChatGateway, // Use forwardRef here
  ) {}

  // Send a message from either rider or customer
  async sendMessage(
    orderId: string,
    senderRole: string,
    message: string,
    riderId: string,
    customerId: string,
  ): Promise<any> {
    try {
      // Validate input parameters
      if (!orderId || !riderId || !customerId || !message || !senderRole) {
        return {
          statusCode: 400,
          message:
            'Missing required fields: orderId, riderId, customerId, message, senderRole',
          data: null,
          status: 'failure',
        };
      }

      // Check if the order exists
      // const existingOrder = await this.Order.findOne({
      //   _id: new Types.ObjectId(orderId),
      //   rider_id: new Types.ObjectId(riderId),
      //   customer_id: new Types.ObjectId(customerId),
      // });
      // 🔧 START: initialize as `let` to allow assignment from both models
      let existingOrder: any = await this.Order.findOne({
        _id: new Types.ObjectId(orderId),
        rider_id: new Types.ObjectId(riderId),
        customer_id: new Types.ObjectId(customerId),
      });
      // 🔧 END

      // 🔧 START: fallback to foodOrderModel if Order is not found
      if (!existingOrder) {
        existingOrder = await this.foodOrderModel.findOne({
          _id: new Types.ObjectId(orderId),
          rider_id: new Types.ObjectId(riderId),
          customer_id: new Types.ObjectId(customerId),
        });
      }
      // 🔧 END

      if (!existingOrder) {
        return {
          statusCode: 404,
          message:
            'Order not found with the given orderId, riderId, and customerId',
          data: null,
          status: 'failure',
        };
      }

      // Check order status
      if (
        ['completed', 'cancelled', 'deleted', 'delivered', 'rejected'].includes(
          existingOrder.status,
        )
      ) {
        return {
          statusCode: 403,
          message: `Chat is not allowed. This order has already been ${existingOrder.status}.`,
          data: null,
          status: 'failure',
        };
      }

      const allowedStatuses = [
        'accepted',
        'arrive_to_pick',
        'picked',
        'arrived_to_destination',
        'ready_to_pickup',
        'picked',
      ];

      if (!allowedStatuses.includes(existingOrder.status)) {
        return {
          statusCode: 403,
          message:
            'Chat is only allowed after the rider has accepted and is processing the order.',
          data: null,
          status: 'failure',
        };
      }

      // Create a new message
      const newMessage = {
        message,
        senderRole,
        seen: false,
        timestamp: new Date(),
      };

      // Update the chat record with the new message
      const updatedChat = await this.chatModel.findOneAndUpdate(
        { orderId, riderId, customerId },
        { $push: { messages: newMessage } },
        { upsert: true, new: true },
      );

      // Create a socket room when chat starts
      const chatRoom = `${orderId}-${riderId}-${customerId}`;

      // Ensure a socket room is created for the chat if not already
      if (!this.chatGateway.isRoomExists(chatRoom)) {
        console.log(`Creating socket room: ${chatRoom}`);
        this.chatGateway.createRoom(chatRoom);
      }

      // Trigger real-time notification
      // console.log('Triggering sendRealTimeNotification with:', {
      //   orderId,
      //   senderRole,
      //   message,
      //   riderId,
      //   customerId,
      // });

      await this.chatGateway.sendRealTimeNotification(
        orderId,
        senderRole,
        message,
        riderId,
        customerId,
      );

      //  console.log('Notification sent');

      // Send notification based on senderRole
      if (senderRole === 'rider') {
        const customer = await this.customerModel.findOne({
          _id: new Types.ObjectId(customerId),
        });
        const rider = await this.riderModel.findOne({
          _id: new Types.ObjectId(riderId),
        });
        const parcelId = new Types.ObjectId(orderId);
        const orderModelToUse =
          existingOrder?.weight !== undefined
            ? this.Order
            : this.foodOrderModel;
        const [notificationData] = await orderModelToUse.aggregate([
          { $match: { _id: parcelId } },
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
            $lookup: {
              from: 'reviews',
              let: { riderId: '$rider_id' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ['$rider_id', '$$riderId'] },
                        { $eq: ['$review_to_rider', true] },
                        { $in: ['$type', ['RIDE', 'PARCEL']] },
                      ],
                    },
                  },
                },
                {
                  $group: {
                    _id: null,
                    averageRating: { $avg: '$rating' },
                    totalReviews: { $sum: 1 },
                  },
                },
              ],
              as: 'riderReviews',
            },
          },
          { $unwind: { path: '$rider', preserveNullAndEmptyArrays: true } },
          { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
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
              secure: 1,
              rider: {
                _id: '$rider._id',
                name: '$rider.name',
                email: '$rider.email',
                phone: '$rider.phone',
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
              riderReviews: {
                $cond: {
                  if: { $gt: [{ $size: '$riderReviews' }, 0] },
                  then: {
                    averageRating: {
                      $round: [
                        { $arrayElemAt: ['$riderReviews.averageRating', 0] },
                        2,
                      ],
                    },
                    totalReviews: {
                      $arrayElemAt: ['$riderReviews.totalReviews', 0],
                    },
                  },
                  else: { averageRating: 0, totalReviews: 0 },
                },
              },
            },
          },
        ]);

        if (customer?.fcm_token) {
          const notificationTitle = 'New message from Rider';
          const notificationBody = message;

          const fcmMessage: any = {
            notification: {
              title: notificationTitle,
              body: notificationBody,
            },
            token: customer.fcm_token,
            data: {
              notification_data: JSON.stringify(notificationData),
              route: 'chat',
            },
            android: { priority: 'high' },
            apns: {
              headers: { 'apns-priority': '10' },
              payload: {
                aps: {
                  alert: { title: notificationTitle, body: notificationBody },
                  'content-available': 1,
                },
              },
            },
          };
          console.log(
            '📦 Sending FCM message to rider:',
            JSON.stringify(fcmMessage, null, 2),
          );
          try {
            await this.firebaseCustomer.messaging().send(fcmMessage);
          } catch (error) {
            console.error('❌ Error sending notification to customer:', error);
          }
        }
      }

      if (senderRole === 'customer') {
        const rider = await this.riderModel.findOne({
          _id: new Types.ObjectId(riderId),
        });

        const customer = await this.customerModel.findOne({
          _id: new Types.ObjectId(customerId),
        });

        // Prepare the entire sorted message list for sending in notifications

        const parcelId = new Types.ObjectId(orderId);
        const orderModelToUse =
          existingOrder?.weight !== undefined
            ? this.Order
            : this.foodOrderModel;
        const [notificationData] = await orderModelToUse.aggregate([
          { $match: { _id: parcelId } },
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
            $lookup: {
              from: 'reviews',
              let: { riderId: '$rider_id' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ['$rider_id', '$$riderId'] },
                        { $eq: ['$review_to_rider', true] },
                        { $in: ['$type', ['RIDE', 'PARCEL']] },
                      ],
                    },
                  },
                },
                {
                  $group: {
                    _id: null,
                    averageRating: { $avg: '$rating' },
                    totalReviews: { $sum: 1 },
                  },
                },
              ],
              as: 'riderReviews',
            },
          },
          { $unwind: { path: '$rider', preserveNullAndEmptyArrays: true } },
          { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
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
              secure: 1,
              rider: {
                _id: '$rider._id',
                name: '$rider.name',
                email: '$rider.email',
                phone: '$rider.phone',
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
              riderReviews: {
                $cond: {
                  if: { $gt: [{ $size: '$riderReviews' }, 0] },
                  then: {
                    averageRating: {
                      $round: [
                        { $arrayElemAt: ['$riderReviews.averageRating', 0] },
                        2,
                      ],
                    },
                    totalReviews: {
                      $arrayElemAt: ['$riderReviews.totalReviews', 0],
                    },
                  },
                  else: { averageRating: 0, totalReviews: 0 },
                },
              },
            },
          },
        ]);

        if (rider?.fcm_token) {
          const notificationTitle = 'New message from Customer';
          const notificationBody = message;
          // const data = { orderId };

          const fcmMessage: any = {
            notification: {
              title: notificationTitle,
              body: notificationBody,
            },
            token: rider.fcm_token,
            data: {
              notification_data: JSON.stringify(notificationData),
              // notification_data: JSON.stringify({
              //   order: fullOrderDetails,
              //   rider: rider, // include rider details
              //   //  customer: customer, // include customer details if needed
              // }),
              route: 'chat',
            },
            android: { priority: 'high' },
            apns: {
              headers: { 'apns-priority': '10' },
              payload: {
                aps: {
                  alert: { title: notificationTitle, body: notificationBody },
                  'content-available': 1,
                },
              },
            },
          };
          console.log(
            '📦 Sending FCM message to rider:',
            JSON.stringify(fcmMessage, null, 2),
          );
          try {
            await this.firebaseRider.messaging().send(fcmMessage);
          } catch (error) {
            console.error('❌ Error sending notification to rider:', error);
          }
        }
      }

      // Sort messages so that the latest one is first
      if (updatedChat?.messages?.length) {
        updatedChat.messages.sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        );
      }

      return {
        statusCode: 200,
        message: 'Message sent successfully',
        data: updatedChat,
        status: 'success',
      };
    } catch (error) {
      console.error('Error sending message:', error);
      return {
        statusCode: 500,
        message: 'Internal server error',
        data: null,
        status: 'failure',
      };
    }
  }

  // Mark all messages as seen for a given orderId and senderRole
  async markAllAsSeen(orderId: string, senderRole: string): Promise<any> {
    try {
      const targetRole = senderRole === 'rider' ? 'customer' : 'rider';

      const chat = await this.chatModel.findOne({ orderId });

      if (!chat) {
        return {
          statusCode: 404,
          message: 'No chat found for the given order and role.',
          data: null,
          status: 'failure',
        };
      }

      let modifiedCount = 0;

      // Only update unseen messages from the targetRole
      chat.messages.forEach((msg) => {
        if (msg.senderRole === targetRole && msg.seen === false) {
          msg.seen = true;
          modifiedCount++;
        }
      });

      if (modifiedCount > 0) {
        await chat.save();
      }

      return {
        statusCode: 200,
        status: 'success',
        message:
          modifiedCount > 0
            ? 'Messages marked as seen!'
            : 'No unseen messages found.',
        data: {
          modifiedCount,
          chat: modifiedCount > 0 ? chat : null,
        },
      };
    } catch (error) {
      console.error('Error updating messages:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Failed to mark messages as seen!',
        data: null,
      };
    }
  }

  // Check unseen messages for a given orderId and senderRole
  async checkUnseenMessages(orderId: string, senderRole: string): Promise<any> {
    try {
      const targetRole = senderRole === 'rider' ? 'customer' : 'rider';

      const chat = await this.chatModel.findOne({ orderId });

      if (!chat) {
        return {
          statusCode: 404,
          message: 'No chat found for the given order and role.',
          data: null,
          status: 'failure',
        };
      }

      const unseenMessages = chat.messages.filter(
        (msg) => msg.senderRole === targetRole && msg.seen === false,
      );

      return {
        statusCode: 200,
        status: 'success',
        message: unseenMessages.length
          ? `${unseenMessages.length}`
          : 'No unseen messages found.',
        data: unseenMessages,
      };
    } catch (error) {
      console.error('Error checking unseen messages:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Failed to check unseen messages!',
        data: null,
      };
    }
  }

  async getMessagesByOrder(orderId: string): Promise<any> {
    try {
      //  console.log('Fetching messages for order ID:', orderId);

      const messagesDoc = await this.chatModel.find({ orderId }).exec();

      // Sort the messages inside each document by timestamp DESC
      const sortedMessagesDoc = messagesDoc.map((doc) => {
        const sortedMessages = doc.messages.sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        );
        return { ...doc.toObject(), messages: sortedMessages };
      });

      return {
        statusCode: 200,
        status: 'success',
        message: 'Messages retrieved successfully!',
        data: sortedMessagesDoc,
      };
    } catch (error) {
      console.error('Error in fetching messages:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Failed to fetch messages!',
        data: null,
      };
    }
  }
}
