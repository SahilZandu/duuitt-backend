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
@WebSocketGateway({
  cors: true,
  transports: ['websocket', 'polling'],
  allowEIO3: true,
  pingInterval: 30000, // 30 seconds
  pingTimeout: 60000, // 60 seconds (should be > pingInterval)
  connectionStateRecovery: {
    maxDisconnectionDuration: 5 * 60 * 1000, // 5 minutes
    skipMiddlewares: true,
  },
  upgradeTimeout: 10000, // 10 seconds
  maxHttpBufferSize: 1e6, // 1MB
})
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
  private clientToUser = new Map<string, string>();
  private lastUpdateAt = new Map<string, number>();
  private socket: Socket;
  private connectionHealth = new Map<
    string,
    { lastPing: number; disconnectCount: number }
  >();
  afterInit(server: Server) {
    console.log('[Socket] Location Gateway initialized');

    // Monitor connection health every 30 seconds
    setInterval(() => {
      this.monitorConnectionHealth();
    }, 30000);
  }

  private monitorConnectionHealth() {
    const now = Date.now();
    const unhealthyConnections = [];

    this.connectionHealth.forEach((health, clientId) => {
      const timeSinceLastPing = now - health.lastPing;

      // If no ping for more than 2 minutes, mark as unhealthy
      if (timeSinceLastPing > 120000) {
        unhealthyConnections.push(clientId);
      }
    });

    if (unhealthyConnections.length > 0) {
      console.log(
        `[Socket] Found ${unhealthyConnections.length} unhealthy connections`,
      );
    }
  }
  async handleConnection(client: Socket) {
    console.log(`[Socket] New connection attempt from ${client.id}`);

    const token = client.handshake.auth.token;

    if (!token) {
      console.log(`[Socket] No token provided for client ${client.id}`);
      // Allow connection but mark as unauthenticated
      client.data.authenticated = false;
      return;
    }

    try {
      const dtoken = await decryptToken(token);
      const payload = await this.jwtService.decode(dtoken);

      if (!payload?.email || !payload?.user_type) {
        console.log(
          `[Socket] Invalid payload for client ${client.id}:`,
          payload,
        );
        client.data.authenticated = false;
        return;
      }

      // Store user info in client data
      client.data.authenticated = true;
      client.data.userId = payload.user_id || payload.sub;
      client.data.userType = payload.user_type;
      client.data.email = payload.email;

      console.log(
        `[Socket] Client ${client.id} authenticated as ${payload.user_type}`,
      );

      // Initialize connection health tracking
      this.connectionHealth.set(client.id, {
        lastPing: Date.now(),
        disconnectCount: 0,
      });
    } catch (err) {
      console.error(
        `[Socket] Authentication error for client ${client.id}:`,
        err.message,
      );
      client.data.authenticated = false;
      // Don't disconnect immediately - let them try to authenticate later
    }
  }
  handleDisconnect(client: Socket) {
    console.log(`[Socket] Client ${client.id} disconnected`);

    const userId = this.clientToUser.get(client.id);
    if (userId) {
      console.log(`[Socket] Removing user ${userId} from active users`);
      this.users.delete(userId);
      this.clientToUser.delete(client.id);

      // Clean up tracking IDs
      const user = this.users.get(userId);
      if (user?.tracking_id) {
        user.tracking_id = [];
      }

      this.server.emit('testevent', {
        data: 0,
        users: Array.from(this.users.values()),
      });
    }

    // Clean up client data
    delete client.data.authenticated;
    delete client.data.userId;
    delete client.data.userType;
    delete client.data.email;

    // Clean up connection health
    this.connectionHealth.delete(client.id);
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    // Update last ping time
    const health = this.connectionHealth.get(client.id);
    if (health) {
      health.lastPing = Date.now();
    }

    // Respond with pong
    client.emit('pong', { timestamp: Date.now() });
  }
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
    // Simple rate-limit: drop updates faster than every 800ms per user
    const now = Date.now();
    const last = this.lastUpdateAt.get(data.user_id) || 0;
    if (now - last < 800) {
      return; // ignore burst
    }
    this.lastUpdateAt.set(data.user_id, now);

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
    this.clientToUser.set(client.id, data.user_id);
    // Ensure client is in a stable per-user room for emits
    try {
      await client.join(data.user_id);
    } catch {}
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
        .to(user_id)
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
            .to(user_id)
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
            .to(user_id)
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
  async remainingDistance(
    @MessageBody()
    data: {
      lat: string;
      lng: string;
      rider_id: string;
      customer_id;
      user_type: string;
      rider_moment?: string;
      root_coordinates?: Array<{
        latitude?: number;
        longitude?: number;
        lat?: number;
        lng?: number;
      }> | null;
      distancekm?: number | null;
      eta?: string | null;
    },
  ) {
    let lat2 = '',
      lng2 = '';
    try {
      // Normalize root_coordinates to latitude/longitude format (full names)
      let normalizedRootCoordinates:
        | Array<{ latitude: number; longitude: number }>
        | null
        | undefined = undefined;

      if (data.root_coordinates !== undefined) {
        if (data.root_coordinates === null) {
          normalizedRootCoordinates = null;
        } else if (Array.isArray(data.root_coordinates)) {
          // Normalize to latitude/longitude format (accept both formats)
          normalizedRootCoordinates = data.root_coordinates
            .map((coord: any) => {
              // Accept both latitude/longitude and lat/lng, but normalize to latitude/longitude
              const latitude =
                coord.latitude !== undefined
                  ? parseFloat(coord.latitude)
                  : coord.lat !== undefined
                    ? parseFloat(coord.lat)
                    : undefined;

              const longitude =
                coord.longitude !== undefined
                  ? parseFloat(coord.longitude)
                  : coord.lng !== undefined
                    ? parseFloat(coord.lng)
                    : undefined;

              // Only include if both latitude and longitude are valid
              if (
                latitude !== undefined &&
                longitude !== undefined &&
                !isNaN(latitude) &&
                !isNaN(longitude)
              ) {
                return { latitude, longitude };
              }
              return null;
            })
            .filter((coord: any) => coord !== null) as Array<{
            latitude: number;
            longitude: number;
          }>;

          // If array becomes empty after filtering, set to null
          if (normalizedRootCoordinates.length === 0) {
            normalizedRootCoordinates = null;
          }
        }
      }

      if (data.user_type == 'rider') {
        lat2 = this.users.get(data.customer_id).lat;
        lng2 = this.users.get(data.customer_id).lng;
        let remaining_distance = getDistance(data.lat, data.lng, lat2, lng2);

        // Get rider_moment, root_coordinates, distancekm, and eta from request or fetch from database
        let rider_moment = data.rider_moment;
        let root_coordinates =
          normalizedRootCoordinates !== undefined
            ? normalizedRootCoordinates
            : data.root_coordinates;
        let distancekm = data.distancekm;
        let eta = data.eta;

        // Save/update data to database if provided
        if (
          rider_moment !== undefined ||
          normalizedRootCoordinates !== undefined ||
          distancekm !== undefined ||
          eta !== undefined
        ) {
          const updateData: any = {
            'current_location.lat': String(data.lat),
            'current_location.lng': String(data.lng),
          };

          if (rider_moment !== undefined) {
            updateData['current_location.rider_moment'] = rider_moment || null;
          }
          if (normalizedRootCoordinates !== undefined) {
            updateData['current_location.root_coordinates'] = normalizedRootCoordinates || null;
          }
          if (distancekm !== undefined) {
            updateData['current_location.distancekm'] = distancekm !== null ? String(distancekm) : null;
          }
          if (eta !== undefined) {
            updateData['current_location.eta'] = eta || null;
          }

          // Update rider location in database
          try {
            await this.riderModel
              .findOneAndUpdate(
                { _id: new mongoose.Types.ObjectId(data.rider_id) },
                { $set: updateData },
                { new: true }
              )
              .exec();
          } catch (updateError) {
            console.error('Error updating rider location:', updateError);
          }
        }

        if (
          !rider_moment ||
          root_coordinates === undefined ||
          distancekm === undefined ||
          eta === undefined
        ) {
          const rider = (await this.riderModel
            .findById(data.rider_id)
            .select(
              'current_location.rider_moment current_location.root_coordinates current_location.distancekm current_location.eta',
            )
            .lean()) as any;

          if (!rider_moment) {
            rider_moment = rider?.current_location?.rider_moment || null;
          }
          if (root_coordinates === undefined) {
            root_coordinates =
              rider?.current_location?.root_coordinates || null;
          }
          if (distancekm === undefined) {
            distancekm = rider?.current_location?.distancekm
              ? parseFloat(rider.current_location.distancekm)
              : null;
          }
          if (eta === undefined) {
            eta = rider?.current_location?.eta || null;
          }
        }

        this.server.to(data.rider_id).emit('getremainingdistance', {
          data: remaining_distance / 1000,
          location: { lat: lat2, lng: lng2 },
          rider_moment: rider_moment,
          root_coordinates: root_coordinates,
          distancekm: distancekm,
          eta: eta,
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

        // For customer, only fetch details from database (don't save)
        let rider_moment = data.rider_moment;
        let root_coordinates =
          normalizedRootCoordinates !== undefined
            ? normalizedRootCoordinates
            : data.root_coordinates;
        let distancekm = data.distancekm;
        let eta = data.eta;

        // Fetch from database if not provided in request
        if (
          !rider_moment ||
          root_coordinates === undefined ||
          distancekm === undefined ||
          eta === undefined
        ) {
          const rider = (await this.riderModel
            .findById(data.rider_id)
            .select(
              'current_location.rider_moment current_location.root_coordinates current_location.distancekm current_location.eta',
            )
            .lean()) as any;

          if (!rider_moment) {
            rider_moment = rider?.current_location?.rider_moment || null;
          }
          if (root_coordinates === undefined) {
            root_coordinates =
              rider?.current_location?.root_coordinates || null;
          }
          if (distancekm === undefined) {
            distancekm = rider?.current_location?.distancekm
              ? parseFloat(rider.current_location.distancekm)
              : null;
          }
          if (eta === undefined) {
            eta = rider?.current_location?.eta || null;
          }
        }

        //   const newData = new this.testModel({
        //     feedback:"remaining-diatance for customer-----"+remaining_distance//rider.toString(),
        //  });
        //  newData.save();
        let d = this.server.to(data.customer_id).emit('getremainingdistance', {
          data: remaining_distance / 1000,
          location: { lat: lat2, lng: lng2 },
          rider_moment: rider_moment,
          root_coordinates: root_coordinates,
          distancekm: distancekm,
          eta: eta,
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
        {
          const existing = this.users.get(body.user_id) || {};
          this.users.set(body.user_id, { ...existing, status: 'occupied' });
        }
        message.notification.title = 'Order accepted';
        message.notification.body = 'Your order have been accepted';
        message.token = this.users.get(body.user_id)?.fcm_token;
        this.firebaseCustomer.messaging().send(message);
        break;
      case 'picked':
        message.notification.title = 'Order picked';
        message.notification.body = 'Your order have been picked';
        message.token = this.users.get(body.user_id)?.fcm_token;
        this.firebaseCustomer.messaging().send(message);
        break;
      case 'arrived_to_destination':
        message.notification.title = 'Order arrived to destination';
        message.notification.body = 'Your order reached at destination';
        message.token = this.users.get(body.user_id)?.fcm_token;
        this.firebaseCustomer.messaging().send(message);
        break;

      case 'cancelled':
        break;
      case 'completed':
        message.notification.title = 'Order completed';
        message.notification.body = 'Your order is completed';
        message.token = this.users.get(body.user_id)?.fcm_token;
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
    let output = user.tracking_id?.find(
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
    const existing = this.users.get(data.user_id) || {};
    this.users.set(data.user_id, {
      ...existing,
      fcm_token: data.fcm_token,
      type: data.user_type ?? existing.type,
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
    this.users.set(data.user_id, user);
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

    const [getRider, getCustomer, getRestaurant] = await Promise.all([
      order.rider_id ? this.riderModel.findById(order.rider_id).lean() : null,
      this.customerModel.findById(order.customer_id).lean(),
      this.restaurantModel.findById(order.restaurant_id).lean(),
    ]);

    const restaurantCoords = Array.isArray(getRestaurant?.location?.coordinates)
      ? getRestaurant.location.coordinates
      : [];

    const restaurantLat = restaurantCoords[1]
      ? parseFloat(restaurantCoords[1])
      : null;
    const restaurantLng = restaurantCoords[0]
      ? parseFloat(restaurantCoords[0])
      : null;

    const customerLat = order.delivery_address?.geo_location?.lat
      ? parseFloat(order.delivery_address.geo_location.lat)
      : null;
    const customerLng = order.delivery_address?.geo_location?.lng
      ? parseFloat(order.delivery_address.geo_location.lng)
      : null;

    if (
      restaurantLat == null ||
      restaurantLng == null ||
      customerLat == null ||
      customerLng == null
    ) {
      return client.emit('track-order-response', {
        error: 'Missing geo location info',
      });
    }

    let riderLat: number | null = null;
    let riderLng: number | null = null;

    if (getRider?.current_location) {
      riderLat = getRider.current_location.lat
        ? parseFloat(getRider.current_location.lat)
        : null;
      riderLng = getRider.current_location.lng
        ? parseFloat(getRider.current_location.lng)
        : null;
    }

    if (getRider && (riderLat == null || riderLng == null)) {
      return client.emit('track-order-response', {
        error: 'Rider location not available',
      });
    }

    // ✅ Calculate distances using Haversine formula
    const distRiderToRestaurant =
      riderLat !== null && riderLng !== null
        ? this.getDistanceKm(riderLat, riderLng, restaurantLat, restaurantLng)
        : null;

    const distRestaurantToCustomer = this.getDistanceKm(
      restaurantLat,
      restaurantLng,
      customerLat,
      customerLng,
    );

    const distRiderToCustomer =
      riderLat !== null && riderLng !== null
        ? this.getDistanceKm(riderLat, riderLng, customerLat, customerLng)
        : null;

    // ✅ Estimate time
    const avgSpeedKmph = 40;
    const eta1Minutes = distRiderToRestaurant
      ? Math.ceil((distRiderToRestaurant / avgSpeedKmph) * 60)
      : 0;

    const eta2Minutes = Math.ceil(
      (distRestaurantToCustomer / avgSpeedKmph) * 60,
    );

    const finalETA = eta1Minutes + eta2Minutes;

    const arrivalToRestaurant = this.formatTimeIST(
      new Date(Date.now() + eta1Minutes * 60 * 1000),
    );

    const arrivalToCustomer = this.formatTimeIST(
      new Date(Date.now() + finalETA * 60 * 1000),
    );

    // ✅ Save ETA info to DB
    await this.foodOrderModel.findByIdAndUpdate(order_id, {
      arrival_time: arrivalToCustomer,
      eta_minutes: finalETA,
    });

    // ✅ Emit structured data
    client.emit('track-order-response', {
      order_id,
      eta_rider_to_restaurant: distRiderToRestaurant ? eta1Minutes : null,
      eta_restaurant_to_customer: eta2Minutes,
      eta_total_minutes: finalETA,
      arrival_to_customer: arrivalToCustomer,
      arrival_to_restaurant: arrivalToRestaurant,
      remaining_distance_meters: distRiderToCustomer
        ? distRiderToCustomer * 1000
        : null,
      status: order.status,
      locations: {
        rider:
          riderLat !== null && riderLng !== null
            ? { lat: riderLat, lng: riderLng }
            : null,
        restaurant: { lat: restaurantLat, lng: restaurantLng },
        customer: { lat: customerLat, lng: customerLng },
      },
      eta_type: getRider ? 'in_transit' : 'awaiting_rider',
    });
  }

  // ✅ Haversine formula to calculate distance in km
  getDistanceKm(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const toRad = (x: number) => (x * Math.PI) / 180;
    const R = 6371; // Radius of Earth in km

    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // ✅ Format time in IST (India)
  formatTimeIST(date: Date): string {
    return date.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }

  @SubscribeMessage('rider-location-by-order')
  async handleRiderLocationByOrder(
    @MessageBody()
    data: { order_id: string; type?: 'food' | 'parcel' | 'ride' },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const orderId = data?.order_id;
      if (!orderId) {
        return client.emit('rider-location-by-order-response', {
          error: 'order_id is required',
        });
      }

      // Resolve order from specified type or probe both
      let order: any = null;
      let collection: 'food' | 'parcel' | 'ride' | null = null;

      if (data?.type === 'food') {
        order = await this.foodOrderModel.findById(orderId).lean();
        collection = order ? 'food' : null;
      } else if (data?.type === 'parcel' || data?.type === 'ride') {
        // In current setup, ride orders share the same collection/model as parcel
        order = await this.Order.findById(orderId).lean();
        collection = order ? (data?.type === 'ride' ? 'ride' : 'parcel') : null;
      } else {
        order = await this.foodOrderModel.findById(orderId).lean();
        collection = order ? 'food' : null;
        if (!order) {
          order = await this.Order.findById(orderId).lean();
          collection = order ? 'parcel' : null;
        }
      }

      if (!order) {
        return client.emit('rider-location-by-order-response', {
          error: 'Order not found',
        });
      }

      const riderId = order?.rider_id?.toString?.();
      if (!riderId) {
        return client.emit('rider-location-by-order-response', {
          order_id: orderId,
          collection,
          rider: null,
          rider_location: null,
          online: false,
          message: 'No rider assigned yet',
        });
      }

      // Fetch rider location only when rider is assigned
      const rider = await this.riderModel
        .findOne({ _id: new Types.ObjectId(riderId) })
        .select({ _id: 1, current_location: 1 })
        .lean();

      const lat = rider?.current_location?.lat
        ? parseFloat(rider.current_location.lat)
        : null;
      const lng = rider?.current_location?.lng
        ? parseFloat(rider.current_location.lng)
        : null;

      const onlineEntry = this.users.get(riderId);
      const onlineLocation = onlineEntry
        ? { lat: onlineEntry.lat, lng: onlineEntry.lng }
        : null;

      client.emit('rider-location-by-order-response', {
        order_id: orderId,
        collection,
        rider: riderId,
        rider_location: lat != null && lng != null ? { lat, lng } : null,
        online: Boolean(onlineEntry),
        online_location: onlineLocation,
        status: order?.status,
      });
    } catch (error) {
      console.error(
        '[rider-location-by-order] error:',
        error?.message || error,
      );
      try {
        const log = new this.testModel({
          feedback: {
            scope: 'rider-location-by-order',
            error: error?.message || error,
          },
        });
        await log.save();
      } catch {}

      client.emit('rider-location-by-order-response', {
        error: 'Failed to resolve rider location for order',
      });
    }
  }

  @SubscribeMessage('request-rider-location')
  async handleRequestRiderLocation(
    @MessageBody()
    data: { customer_id: string; rider_id: string; order_id?: string },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const { customer_id, rider_id, order_id } = data || ({} as any);
      if (!customer_id || !rider_id) {
        return client.emit('rider-location-update', {
          error: 'customer_id and rider_id are required',
        });
      }

      // If rider is connected via socket, forward a live request
      const riderClient = this.users.get(rider_id);
      if (riderClient?.client_id) {
        this.server.to(riderClient.client_id).emit('rider-location-request', {
          rider_id,
          customer_id,
          order_id: order_id || null,
        });
        // Optionally inform customer that request was forwarded
        const customerClient = this.users.get(customer_id);
        if (customerClient?.client_id) {
          this.server
            .to(customerClient.client_id)
            .emit('rider-location-update', {
              rider_id,
              forwarded: true,
              online: true,
              source: 'forwarded',
            });
        } else {
          client.emit('rider-location-update', {
            rider_id,
            forwarded: true,
            online: true,
            source: 'forwarded',
          });
        }
        return;
      }

      // Fallback: rider not online -> use in-memory or DB
      let fallbackLocation: {
        lat: number | string;
        lng: number | string;
      } | null = null;
      if (riderClient?.lat && riderClient?.lng) {
        fallbackLocation = { lat: riderClient.lat, lng: riderClient.lng };
      } else {
        const rider = await this.riderModel
          .findOne({ _id: new Types.ObjectId(rider_id) })
          .select({ current_location: 1 })
          .lean();
        if (rider?.current_location?.lat && rider?.current_location?.lng) {
          fallbackLocation = {
            lat: rider.current_location.lat,
            lng: rider.current_location.lng,
          };
        }
      }

      const payload = {
        rider_id,
        online: false,
        source: 'fallback',
        location:
          fallbackLocation &&
          fallbackLocation.lat != null &&
          fallbackLocation.lng != null
            ? {
                lat:
                  typeof fallbackLocation.lat === 'string'
                    ? parseFloat(fallbackLocation.lat)
                    : fallbackLocation.lat,
                lng:
                  typeof fallbackLocation.lng === 'string'
                    ? parseFloat(fallbackLocation.lng)
                    : fallbackLocation.lng,
              }
            : null,
      };

      const customerClient = this.users.get(customer_id);
      if (customerClient?.client_id) {
        this.server
          .to(customerClient.client_id)
          .emit('rider-location-update', payload);
      } else {
        client.emit('rider-location-update', payload);
      }
    } catch (error) {
      console.error('[request-rider-location] error:', error?.message || error);
      try {
        const log = new this.testModel({
          feedback: {
            scope: 'request-rider-location',
            error: error?.message || error,
          },
        });
        await log.save();
      } catch {}
      client.emit('rider-location-update', {
        error: 'Failed to handle rider location request',
      });
    }
  }

  @SubscribeMessage('rider-location-response')
  async handleRiderLocationResponse(
    @MessageBody()
    data: {
      rider_id: string;
      customer_id: string;
      lat: number | string;
      lng: number | string;
      order_id?: string;
    },
  ) {
    try {
      const { rider_id, customer_id, lat, lng, order_id } = data || ({} as any);
      if (!rider_id || !customer_id) {
        return;
      }

      const normalized = {
        lat: typeof lat === 'string' ? parseFloat(lat) : lat,
        lng: typeof lng === 'string' ? parseFloat(lng) : lng,
      };

      const payload = {
        rider_id,
        customer_id,
        order_id: order_id || null,
        online: true,
        source: 'rider',
        location:
          normalized.lat != null && normalized.lng != null
            ? { lat: normalized.lat, lng: normalized.lng }
            : null,
      };

      const customerClient = this.users.get(customer_id);
      if (customerClient?.client_id) {
        this.server
          .to(customerClient.client_id)
          .emit('rider-location-update', payload);
      }
    } catch (error) {
      console.error(
        '[rider-location-response] error:',
        error?.message || error,
      );
      try {
        const log = new this.testModel({
          feedback: {
            scope: 'rider-location-response',
            error: error?.message || error,
          },
        });
        await log.save();
      } catch {}
    }
  }
}
