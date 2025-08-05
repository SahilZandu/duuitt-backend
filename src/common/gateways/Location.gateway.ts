import {
  ConnectedSocket,
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, Inject } from '@nestjs/common';
import mongoose, { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Rider } from 'src/riders/entities/rider.schema';
import { getDistance } from './LocationService';
import { Test } from 'src/test/entities/test.entity';
import { JwtService } from '@nestjs/jwt';
import { decryptToken } from 'src/common/utilities/encrypting_&_decrypting_token';
import { Order } from 'src/order/schema/order.schema';
import { FoodOrder } from 'src/food/food-order/entities/food-order.entity';
import axios from 'axios';
import { Customer } from 'src/customer/schemas/customer.schema';
import { Restaurant } from 'src/food/restaurant/entities/restaurant.entity';
@Injectable()
@WebSocketGateway({ cors: true })
export class LocationGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;
  constructor(
    @InjectModel('Rider') private readonly riderModel: Model<Rider>,
    @Inject('FIREBASE_CUSTOMER') private readonly firebaseCustomer,
    @Inject('FIREBASE_RIDER') private readonly firebaseRider,
    @InjectModel('Test') private readonly testModel: Model<Test>,
    @InjectModel('Order') private readonly Order: Model<Order>,
    @InjectModel('FoodOrder') private readonly foodOrderModel: Model<FoodOrder>,
    @InjectModel('Customer') private readonly customerModel: Model<Customer>,
    @InjectModel('Restaurant')
    private readonly restaurantModel: Model<Restaurant>,
    private readonly jwtService: JwtService,
  ) {}
  private users = new Map();
  private socket: Socket;
  afterInit(server: Server) {}
  async handleConnection(client: Socket) {
    const token = client.handshake.auth.token;

    if (!token) {
      // const newData = new this.testModel({
      //     feedback:{" token does not  exists ":"token does not  exist"}//rider.toString(),
      //  });
      //   newData.save();
      //  client.disconnect();
    } else {
      {
        //   const newData = new this.testModel({
        //     feedback:{" token exists ":"token exist"}//rider.toString(),
        //  });
        //   newData.save();
      }
      try {
        let dtoken = await decryptToken(token);
        //   const newData1 = await new this.testModel({
        //     feedback:{"decrypted token":dtoken}//rider.toString(),
        //  });
        //   newData1.save();
        let payload = await this.jwtService.decode(dtoken);
        //    const newData = new this.testModel({
        //     feedback:{"payload":payload}//rider.toString(),
        //  });
        //   newData.save();
        if (!payload.email || !payload.user_type) {
          //   const newData =  new this.testModel({
          //     feedback:{"wrong payload":payload}//rider.toString(),
          //  });
          //   newData.save();
          // client.disconnect()
        }
      } catch (err) {
        //   const newData = new this.testModel({
        //     feedback:{"err":err}//rider.toString(),
        //  });
        //   newData.save();
        client.disconnect();
      }
    }
  }
  handleDisconnect(client: Socket) {}
  @SubscribeMessage('update-location')
  async handleUpdateLocation(
    @MessageBody()
    data: {
      lat: string;
      lng: string;
      fcm_token: string;
      user_id: string;
      user_type: string;
      status: string;
    },
    @ConnectedSocket() client: Socket,
  ) {
    const newData = new this.testModel({
      feedback: { 'data from frontend ': data }, //rider.toString(),
    });
    await newData.save();
    //    const newData1 = new this.testModel({
    //     feedback:{"another dedug after adding data ":{
    //       "get user":this.users.get(data.user_id),
    //       "data-user":data.user_id
    //     }}//rider.toString(),
    //  });
    //    await newData1.save();

    if (this.users.get(data.user_id)) {
      let user = this.users.get(data.user_id);
      user.lat = data.lat;
      (user.lng = data.lng),
        (user.client_id = client.id),
        (user.user_id = data.user_id);
      if (!user.tracking_id) {
        user.tracking_id = [];
      }
      const newData = new this.testModel({
        feedback: { 'user updated ': user }, //rider.toString(),
      });
      await newData.save();
    } else {
      this.users.set(data.user_id, {
        lat: data.lat,
        lng: data.lng,
        client_id: client.id,
        user_id: data.user_id,
        type: data.user_type ? data.user_type : 'unknown',
        status: 'available',
        fcm_token: data.fcm_token,
        tracking_id: [],
      });
      const newData = new this.testModel({
        feedback: { 'new user joined': Array.from(this.users.values()) }, //rider.toString(),
      });
      await newData.save();
    }
    try {
      this.server.emit('testevent', {
        data: 0,
        users: Array.from(this.users.values()),
      });
    } catch (err) {
      const newData = new this.testModel({
        feedback: { 'update location issue': err }, //rider.toString(),
      });
      await newData.save();
    }
  }
  @SubscribeMessage('update-user-type')
  async updateUserType(
    @MessageBody()
    data: {
      lat: string;
      lng: string;
      user_id: string;
      user_type;
    },
  ) {
    let udata = this.users.get(data.user_id);
    udata.user_type = data.user_type;
  }

  @SubscribeMessage('find-nearby-riders')
  async handleFindNearbyRiders(
    @MessageBody()
    data: {
      lat: string;
      lng: string;
      user_id: string;
      order_id: string;
      refresh: string;
    },
  ) {
    const { lat, lng, user_id } = data;
    const newData = new this.testModel({
      feedback: 'inside find-by-riders', //rider.toString()
    });
    await newData.save();

    if (data.refresh == 'refresh') {
      const nearbyRiders = Array.from(this.users.entries())
        .filter(([id, rider]) => {
          if (
            rider.type == 'rider' &&
            this.haversineDistance(lat, lng, rider.lat, rider.lng) <= 5
          ) {
            return rider;
          }
        })
        .map(([id, rider]) => rider);
      const transformedData = nearbyRiders.map((item) => ({
        geo_location: {
          lat: item.lat,
          lng: item.lng,
        },
        rider_id: item.user_id,
      }));
      let riders = await this.server
        .to(this.users.get(user_id).client_id)
        .emit('near-by-riders', { data: transformedData });
      await this.sendNotificationsToRiders(nearbyRiders);
    } else {
      const nearbyRiders = Array.from(this.users.entries())
        .filter(([id, rider]) => {
          if (
            rider.type == 'rider' &&
            this.haversineDistance(lat, lng, rider.lat, rider.lng) <= 5
          ) {
            return rider;
          }
        })
        .map(([id, rider]) => rider);
      this.server.emit('testevent', {
        data: 0,
        users: Array.from(this.users.values()),
      });

      try {
        if (nearbyRiders.length > 0) {
          let send_notification_to = [];
          const transformedData = nearbyRiders.map((item) => {
            if (!item.tracking_id?.includes(data.order_id)) {
              send_notification_to.push(item);
              let u = this.users.get(item.user_id);
              u.tracking_id.push(data.order_id);
            }
            return {
              geo_location: {
                lat: item.lat,
                lng: item.lng,
              },
              rider_id: item.user_id,
            };
          });
          let riders = await this.server
            .to(this.users.get(user_id).client_id)
            .emit('near-by-riders', { data: transformedData });
          const newData2 = new this.testModel({
            feedback: {
              'nearby riders': nearbyRiders,
              'emit-to': this.users.get(user_id).client_id,
              'transformed-data': transformedData,
              send_notification_to: send_notification_to,
            }, //rider.toString()
          });
          await newData2.save();

          await this.sendNotificationsToRiders(send_notification_to);
        } else {
          let riders = await this.server
            .to(this.users.get(user_id).client_id)
            .emit('near-by-riders', { data: null });
          //    const newData3 = new this.testModel({
          //     feedback:{"nearby ":nearbyRiders}//rider.toString()
          //  });
          const newData3 = new this.testModel({
            feedback: {
              'notifications not  send to these riders no nearby rider': 0,
            }, //rider.toString()
          });
          await newData3.save();
        }

        //   const newData2 = new this.testModel({
        //     feedback:{"nearby riders":nearbyRiders,
        //              "emit-to":this.users.get(user_id).client_id,
        //              "transformed-data":transformedData
        //     }//rider.toString()
        //  });
        //  newData2.save();
      } catch (err) {
        // console.log("hello",err);
        const newData = new this.testModel({
          feedback: err, //rider.toString()
        });
        await newData.save();
      }
    }
  }
  // private async sendNotificationsToRiders(riders) {
  //   const newData = new this.testModel({
  //     feedback: { 'inside notification': riders }, //rider.toString()
  //   });
  //   await newData.save();
  //   const notificationPromises = riders.map(async (item) => {
  //     if (item && item.fcm_token) {
  //       const newData = new this.testModel({
  //         feedback: 'if-item==' + item,
  //       });
  //       await newData.save();
  //       var message: any = {
  //         notification: {
  //           title: 'New Order Available',
  //           body: 'You have a new order to pick up. Please check the details in your rider dashboard',
  //         },
  //         token: item.fcm_token,
  //         data: { route: 'homeRefresh' },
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
  //                 title: 'New Order Available',
  //                 body: 'You have a new order to pick up. Please check the details in your rider dashboard',
  //               },
  //               'content-available': 1,
  //             },
  //           },
  //         },
  //       };
  //       try {
  //         let d = await this.firebaseRider.messaging().send(message);
  //         const newData = new this.testModel({
  //           feedback: d, //rider.toString()
  //         });
  //         newData.save();
  //       } catch (err) {
  //         let d = await this.firebaseRider.messaging().send(message);
  //         const newData = new this.testModel({
  //           feedback: err, //rider.toString()
  //         });
  //         newData.save();
  //       }
  //     }
  //   });
  //   await Promise.all(notificationPromises);
  // }
  private async sendNotificationsToRiders(riders) {
    const newData = new this.testModel({
      feedback: { 'inside notification': riders },
    });
    await newData.save();

    const notificationPromises = riders.map(async (item) => {
      if (item && item.fcm_token) {
        const testLog = new this.testModel({
          feedback: 'if-item==' + item._id,
        });
        await testLog.save();

        const message: any = {
          notification: {
            title: 'New Order Available',
            body: 'You have a new order to pick up. Please check the details in your rider dashboard',
          },
          token: item.fcm_token,
          data: { route: 'homeRefresh' },
          android: { priority: 'high' },
          apns: {
            headers: { 'apns-priority': '10' },
            payload: {
              aps: {
                alert: {
                  title: 'New Order Available',
                  body: 'You have a new order to pick up. Please check the details in your rider dashboard',
                },
                'content-available': 1,
              },
            },
          },
        };

        try {
          // ✅ Send notification
          await this.firebaseRider.messaging().send(message);
          console.log(`📲 Notification sent to rider ${item._id}`);
        } catch (err) {
          console.error(
            `❌ Failed to notify rider ${item._id}:`,
            err.message || err,
          );

          // ✅ Handle unregistered/invalid token
          if (err.code === 'messaging/registration-token-not-registered') {
            await this.riderModel.findByIdAndUpdate(item._id, {
              $unset: { fcm_token: '' },
            });
            console.log(`🧹 Removed invalid FCM token for rider ${item._id}`);
          }
        }
      }
    });

    await Promise.all(notificationPromises);
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
  @SubscribeMessage('remove-user')
  disconnect(@MessageBody() data: { user_id: string }) {
    this.users.delete(data.user_id);
    this.server.emit('testevent', {
      data: 0,
      users: Array.from(this.users.values()),
    });
  }
  private haversineDistance(
    lat1: string,
    lon1: string,
    lat2: string,
    lon2: string,
  ): number {
    //   const newData2 = new this.testModel({
    //     feedback:{
    //              "lat1-data":lat1,
    //              lat2:lat2,
    //              lon1:lon1,
    //              lon2:lon2
    //     }//rider.toString()
    //  });
    //  newData2.save();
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
    //   const newData3 = new this.testModel({
    //     feedback:{
    //              "distance":R * c,

    //     }//rider.toString()
    //  });
    //  newData3.save();
    return R * c; // Distance in km
  }
  @SubscribeMessage('remaining-distance')
  remainingDistance(
    @MessageBody()
    data: {
      lat: string;
      lng: string;
      rider_id: string;
      customer_id;
      user_type: string;
    },
  ) {
    let lat2 = '',
      lng2 = '';
    try {
      if (data.user_type == 'rider') {
        lat2 = this.users.get(data.customer_id).lat;
        lng2 = this.users.get(data.customer_id).lng;
        let remaining_distance = getDistance(data.lat, data.lng, lat2, lng2);
        this.server
          .to(this.users.get(data.rider_id).client_id)
          .emit('getremainingdistance', {
            data: remaining_distance / 1000,
            location: { lat: lat2, lng: lng2 },
          });
        //   const newData = new this.testModel({
        //     feedback:"remaining-diatance for rider-----"+remaining_distance//rider.toString(),
        //  });
        //  newData.save();
        this.server.emit('testevent', {
          data: 0,
          users: Array.from(this.users.values()),
        });
      } else {
        lat2 = this.users.get(data.rider_id).lat;
        lng2 = this.users.get(data.rider_id).lng;
        //  console.log(data,lat2,lng2);
        let remaining_distance = getDistance(data.lat, data.lng, lat2, lng2);
        console.log(
          'remaining-diatance-----',
          remaining_distance,
          this.users.get(data.customer_id),
        );
        //   const newData = new this.testModel({
        //     feedback:"remaining-diatance for customer-----"+remaining_distance//rider.toString(),
        //  });
        //  newData.save();
        let d = this.server
          .to(this.users.get(data.customer_id).client_id)
          .emit('getremainingdistance', {
            data: remaining_distance / 1000,
            location: { lat: lat2, lng: lng2 },
          });
        //    const newData1 = new this.testModel({
        //     feedback:"output for customer-----"+d//rider.toString(),
        //  });
        //  newData1.save();
        this.server.emit('testevent', {
          data: 0,
          users: Array.from(this.users.values()),
        });
      }
    } catch (err) {
      const newData = new this.testModel({
        feedback: err, //rider.toString(),
      });
      newData.save();
      //  this.server.emit('testevent',{data:0,users:err})
    }
  }

  @SubscribeMessage('send-notification')
  async updateOrderStatus(
    @MessageBody()
    body: {
      user_id: string;
      send_notification_to: string;
      order_status: string;
    },
  ) {
    //'accepted','arrive_to_pick','picked','arrived_to_destination', 'rejected', 'completed',"cancelled"
    var message = {
      notification: {
        title: null,
        body: null,
      },
      token: null,
    };
    switch (body.order_status) {
      case 'accepted':
        this.users.set(body.user_id, { status: 'occupied' });
        message.notification.title = 'Order accepted';
        message.notification.body = 'Your order have been accepted';
        message.token = this.users.get(body.user_id).fcm_token;
        this.firebaseCustomer.messaging().send(message);
        break;
      case 'picked':
        message.notification.title = 'Order picked';
        message.notification.body = 'Your order have been picked';
        message.token = this.users.get(body.user_id).fcm_token;
        this.firebaseCustomer.messaging().send(message);
        break;
      case 'arrived_to_destination':
        message.notification.title = 'Order arrived to destination';
        message.notification.body = 'Your order reached at destination';
        message.token = this.users.get(body.user_id).fcm_token;
        this.firebaseCustomer.messaging().send(message);
        break;

      case 'cancelled':
        break;
      case 'completed':
        message.notification.title = 'Order completed';
        message.notification.body = 'Your order is completed';
        message.token = this.users.get(body.user_id).fcm_token;
        this.firebaseCustomer.messaging().send(message);
        break;
    }
  }
  @SubscribeMessage('rider-accept-order')
  async addOrder(
    @MessageBody()
    body: {
      rider_id: string;
      customer_id: string;
      order_id: string;
    },
  ) {
    let user = this.users.get(body.customer_id);
    let output = user.trackng_id.find(
      (order) => order.order_id === body.order_id,
    );
    if (output) {
      output.rider_id = body.rider_id;
    }
  }
  @SubscribeMessage('update-fcm-token')
  updateFcmToken(
    @MessageBody()
    data: {
      user_id: string;
      fcm_token: string;
      user_type: string;
    },
  ) {
    this.users.set(data.user_id, {
      fcm_token: data.fcm_token,
      type: data.user_type,
    });
  }
  @SubscribeMessage('update-rider-status')
  updateRiderStatus(@MessageBody() data: { user_id: string; status: string }) {
    let user = this.users.get(data.user_id);
    if (data.status == 'available') {
      if (user.tracking_id.length == 0) {
        user.status = 'available';
      }
    } else {
      user.status = 'occupied';
    }
  }
  @SubscribeMessage('remove-tracking-id')
  removeTrackingId(
    client: Socket,
    @MessageBody() data: { user_id: string; order_id: string },
  ) {
    //   const newData3 = new this.testModel({
    //     feedback:{"Remove tracking id ":client}//rider.toString()
    //  });
    let user = this.users.get(data.user_id);
    user.tracking_id = user.tracking_id.filter((id) => id !== data.order_id);
  }
  @SubscribeMessage('remove-all-users')
  removeAllUsers() {
    this.users.clear();
    this.server.emit('testevent', {
      data: 0,
      users: Array.from(this.users.values()),
    });
  }
  // removetrackingid(){
  //   let data= this.server.emit('remove-tracking-id', {"user_id":123,
  //       order_id:1234
  //       });
  // }

  @SubscribeMessage('etaToCustomerLocation')
  async etaToCustomerLocation(@MessageBody() data: { order_id: string }) {
    try {
      console.log('[Socket] etaToCustomerLocation received', data);

      // Step 1: Get the order
      const order = await this.Order.findOne({
        _id: new Types.ObjectId(data.order_id),
      });

      if (
        !order ||
        !order.sender_address?.geo_location?.lat ||
        !order.sender_address?.geo_location?.lng
      ) {
        throw new Error('Order or sender geo location not found');
      }

      if (!order.rider_id) {
        throw new Error('No rider assigned to this order');
      }

      const customer_id = order.customer_id?.toString();
      const rider_id = order.rider_id?.toString();

      // Step 2: Get the rider's current location
      const rider = await this.riderModel.findOne({
        _id: new Types.ObjectId(rider_id),
      });
      if (
        !rider ||
        !rider.current_location?.lat ||
        !rider.current_location?.lng
      ) {
        throw new Error('Rider or rider location not found');
      }

      // Step 3: Parse coordinates
      const originLat = parseFloat(rider.current_location.lat);
      const originLng = parseFloat(rider.current_location.lng);
      const destLat = parseFloat(order.sender_address.geo_location.lat);
      const destLng = parseFloat(order.sender_address.geo_location.lng);

      if (
        isNaN(originLat) ||
        isNaN(originLng) ||
        isNaN(destLat) ||
        isNaN(destLng)
      ) {
        throw new Error('Invalid coordinates');
      }

      // Step 4: Calculate distance and ETA
      const distance = this.calculateDistance(
        originLat,
        originLng,
        destLat,
        destLng,
      ); // in meters
      const averageSpeed = 8.33; // meters per second (~30 km/h)
      const estimatedSeconds = Math.round(distance / averageSpeed);
      const formattedEta = this.formatEta(estimatedSeconds);

      const payload = {
        distance_km: +(distance / 1000).toFixed(2),
        eta: formattedEta,
        order_id: data.order_id,
        sender_address: order.sender_address,
        customer_location: {
          lat: destLat,
          lng: destLng,
        },
      };

      // Step 5: Emit result to customer socket
      const customerClient = this.users.get(customer_id);
      if (customerClient?.client_id) {
        this.server
          .to(customerClient.client_id)
          .emit('getEtaToCustomer', payload);
      }

      // (Optional) Debug event
      this.server.emit('testevent', {
        data: 0,
        users: Array.from(this.users.values()),
      });
    } catch (error) {
      console.error('[ETA Error]', error.message || error);
      const log = new this.testModel({ feedback: error.message || error });
      await log.save();
    }
  }
  calculateDistance(
    originLat: number,
    originLng: number,
    destLat: number,
    destLng: number,
  ): number {
    const toRadians = (degree: number) => degree * (Math.PI / 180);

    const R = 6371000; // Earth radius in meters
    const φ1 = toRadians(originLat);
    const φ2 = toRadians(destLat);
    const Δφ = toRadians(destLat - originLat);
    const Δλ = toRadians(destLng - originLng);

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  formatEta(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}m ${secs}s`;
  }

  @SubscribeMessage('track-order')
  async handleTrackOrder(
    @MessageBody() data: { order_id: string },
    @ConnectedSocket() client: Socket,
  ) {
    const { order_id } = data;

    const order = await this.foodOrderModel.findById(order_id).lean();
    if (!order) {
      return client.emit('track-order-response', { error: 'Order not found' });
    }

    const getRider = await this.riderModel.findById(order.rider_id).lean();
    const getCustomer = await this.customerModel
      .findById(order.customer_id)
      .lean();
    const getRestaurant = await this.restaurantModel
      .findById(order.restaurant_id)
      .lean();

    const restaurantCoords = Array.isArray(getRestaurant?.location?.coordinates)
      ? getRestaurant.location.coordinates
      : [];

    const restaurantLat = restaurantCoords[1] ?? null;
    const restaurantLng = restaurantCoords[0] ?? null;
    const customerLat = order.delivery_address?.geo_location?.lat;
    const customerLng = order.delivery_address?.geo_location?.lng;
    const riderLat = getRider?.current_location?.lat;
    const riderLng = getRider?.current_location?.lng;

    const apiKey = process.env.GOOGLE_MAPS_API_KEY;

    if (!restaurantLat || !restaurantLng || !customerLat || !customerLng) {
      return client.emit('track-order-response', {
        error: 'Missing geo location info',
      });
    }

    let eta1Minutes = 0;
    let eta2Minutes = 0;
    let arrivalToRestaurant: string | null = null;
    let arrivalToCustomer: string | null = null;
    let remaining_distance = 0;
    let lat2 = null;
    let lng2 = null;

    if (!riderLat || !riderLng) {
      return client.emit('track-order-response', {
        error: 'Rider location missing',
      });
    }

    // 🔸 Step 1: Rider → Restaurant
    const step1URL = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${riderLat},${riderLng}&destinations=${restaurantLat},${restaurantLng}&mode=driving&departure_time=now&units=metric&key=${apiKey}`;
    const step1Res = await axios.get(step1URL);
    const step1Element = step1Res?.data?.rows?.[0]?.elements?.[0];

    if (step1Element?.status === 'OK') {
      const duration1 = step1Element.duration.value;
      eta1Minutes = Math.ceil(duration1 / 60);
      arrivalToRestaurant = this.formatTimeIST(
        new Date(Date.now() + duration1 * 1000),
      );
    }

    // ❗ Rider is not assigned yet
    if (!order.rider_id) {
      return client.emit('track-order-response', {
        stage: 'waiting_for_restaurant',
        eta_rider_to_restaurant: eta1Minutes,
        arrival_to_restaurant: arrivalToRestaurant,
        eta_total_minutes: eta1Minutes,
      });
    }

    // 🔹 Step 2: Restaurant → Customer
    const step2URL = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${restaurantLat},${restaurantLng}&destinations=${customerLat},${customerLng}&mode=driving&departure_time=now&units=metric&key=${apiKey}`;
    const step2Res = await axios.get(step2URL);
    const step2Element = step2Res?.data?.rows?.[0]?.elements?.[0];

    if (step2Element?.status === 'OK') {
      const duration2 = step2Element.duration.value;
      eta2Minutes = Math.ceil(duration2 / 60);
      const totalSeconds = eta1Minutes * 60 + duration2;
      arrivalToCustomer = this.formatTimeIST(
        new Date(Date.now() + totalSeconds * 1000),
      );
    }

    const finalETA = eta1Minutes + eta2Minutes;

    // ✅ Save arrival_time & eta_minutes to foodOrder
    await this.foodOrderModel.findByIdAndUpdate(order_id, {
      arrival_time: arrivalToCustomer ?? null,
      eta_minutes: finalETA?.toString() ?? '0',
    });

    // Optional: Calculate remaining distance from rider to customer
    const distanceURL = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${riderLat},${riderLng}&destinations=${customerLat},${customerLng}&mode=driving&units=metric&key=${apiKey}`;
    const distRes = await axios.get(distanceURL);
    const distElement = distRes?.data?.rows?.[0]?.elements?.[0];
    if (distElement?.status === 'OK') {
      remaining_distance = distElement.distance?.value || 0; // in meters
      lat2 = riderLat;
      lng2 = riderLng;
    }

    // ✅ Emit to requesting socket
    client.emit('track-order-response', {
      order_id,
      eta_rider_to_restaurant: eta1Minutes,
      eta_restaurant_to_customer: eta2Minutes,
      eta_total_minutes: finalETA,
      arrival_to_customer: arrivalToCustomer,
      arrival_to_restaurant: arrivalToRestaurant,
      status: order.status,
    });

    // ✅ Emit to customer's socket with live info
    const customerClient = this.users.get(order.customer_id);
    if (customerClient?.client_id) {
      this.server.to(customerClient.client_id).emit('trackOrderProgress', {
        order_id,
        eta_rider_to_restaurant: eta1Minutes,
        eta_restaurant_to_customer: eta2Minutes,
        eta_total_minutes: finalETA,
        arrival_to_customer: arrivalToCustomer,
        arrival_to_restaurant: arrivalToRestaurant,
        remaining_distance: remaining_distance / 1000, // km
        location: { lat: lat2, lng: lng2 },
        status: order.status,
      });
    }
  }

  private formatTimeIST(date: Date): string {
    return new Date(date).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour12: true,
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
