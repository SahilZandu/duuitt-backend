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
import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Rider } from 'src/riders/entities/rider.schema';
import { getDistance } from './LocationService';
import { Test } from 'src/test/entities/test.entity';
import { JwtService } from '@nestjs/jwt';
import { decryptToken } from 'src/common/utilities/encrypting_&_decrypting_token';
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
    await this.testModel.create({
      feedback: { 'inside notification': riders },
    });
  
    const notificationPromises = riders.map(async (item) => {
      if (item && item.fcm_token) {
        await this.testModel.create({
          feedback: { 'attempting to send to': item.fcm_token },
        });
  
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
          const response = await this.firebaseRider.messaging().send(message);
          await this.testModel.create({
            feedback: { token: item.fcm_token, response },
          });
        } catch (err) {
          await this.testModel.create({
            feedback: {
              token: item.fcm_token,
              error: err?.message || 'Unknown error',
            },
          });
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
  // @SubscribeMessage('remaining-distance')
  // remainingDistance(
  //   @MessageBody()
  //   data: {
  //     lat: string;
  //     lng: string;
  //     rider_id: string;
  //     customer_id;
  //     user_type: string;
  //   },
  // ) {
  //   let lat2 = '',
  //     lng2 = '';
  //   try {
  //     if (data.user_type == 'rider') {
  //       lat2 = this.users.get(data.customer_id).lat;
  //       lng2 = this.users.get(data.customer_id).lng;
  //       let remaining_distance = getDistance(data.lat, data.lng, lat2, lng2);
  //       // === Added code for estimated time to arrival (ETA) ===shivendra
  //       const averageSpeed = 8.33; // meters per second (~30 km/h)
  //       const estimatedTimeInSeconds = Math.round(
  //         remaining_distance / averageSpeed,
  //       );
  //       const etaMinutes = Math.ceil(estimatedTimeInSeconds / 60);
  //       // === End of added ETA code ===shivendra
  //       this.server
  //         .to(this.users.get(data.rider_id).client_id)
  //         .emit('getremainingdistance', {
  //           data: remaining_distance / 1000,
  //           location: { lat: lat2, lng: lng2 },
  //           eta_minutes: etaMinutes, // <-- added field shivendra
  //         });
  //       //   const newData = new this.testModel({
  //       //     feedback:"remaining-diatance for rider-----"+remaining_distance//rider.toString(),
  //       //  });
  //       //  newData.save();
  //       this.server.emit('testevent', {
  //         data: 0,
  //         users: Array.from(this.users.values()),
  //       });
  //     } else {
  //       lat2 = this.users.get(data.rider_id).lat;
  //       lng2 = this.users.get(data.rider_id).lng;
  //       //  console.log(data,lat2,lng2);
  //       let remaining_distance = getDistance(data.lat, data.lng, lat2, lng2);

  //       // === Added code for estimated time to arrival (ETA) ===  shivendra
  //       const averageSpeed = 8.33; // meters per second (~30 km/h)
  //       const estimatedTimeInSeconds = Math.round(
  //         remaining_distance / averageSpeed,
  //       );
  //       const etaMinutes = Math.ceil(estimatedTimeInSeconds / 60);
  //       // === End of added ETA code === shivendra

  //       console.log(
  //         'remaining-diatance-----',
  //         remaining_distance,
  //         this.users.get(data.customer_id),
  //       );
  //       //   const newData = new this.testModel({
  //       //     feedback:"remaining-diatance for customer-----"+remaining_distance//rider.toString(),
  //       //  });
  //       //  newData.save();
  //       let d = this.server
  //         .to(this.users.get(data.customer_id).client_id)
  //         .emit('getremainingdistance', {
  //           data: remaining_distance / 1000,
  //           location: { lat: lat2, lng: lng2 },
  //           eta_minutes: etaMinutes, // <-- added field  shivendra
  //         });
  //       //    const newData1 = new this.testModel({
  //       //     feedback:"output for customer-----"+d//rider.toString(),
  //       //  });
  //       //  newData1.save();
  //       this.server.emit('testevent', {
  //         data: 0,
  //         users: Array.from(this.users.values()),
  //       });
  //     }
  //   } catch (err) {
  //     const newData = new this.testModel({
  //       feedback: err, //rider.toString(),
  //     });
  //     newData.save();
  //     //  this.server.emit('testevent',{data:0,users:err})
  //   }
  // }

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

  @SubscribeMessage('remaining-distance')
  remainingDistance(
    @MessageBody()
    data: {
      lat: string;
      lng: string;
      rider_id: string;
      customer_id: string;
      user_type: string;
    },
  ) {
    let lat2 = '',
      lng2 = '';
    try {
      if (data.user_type == 'rider') {
        lat2 = this.users.get(data.customer_id).lat;
        lng2 = this.users.get(data.customer_id).lng;
        let remaining_distance = this.calculateDistance(
          parseFloat(data.lat),
          parseFloat(data.lng),
          parseFloat(lat2),
          parseFloat(lng2),
        );

        // === Added code by shivendra ===
        const averageSpeed = 8.33; // meters per second (~30 km/h)
        const estimatedTimeInSeconds = Math.round(
          remaining_distance / averageSpeed,
        );
        const etaFormatted = this.formatEta(estimatedTimeInSeconds);
        // === End of added code by shivendra ===

        this.server
          .to(this.users.get(data.rider_id).client_id)
          .emit('getremainingdistance', {
            data: remaining_distance / 1000,
            location: { lat: lat2, lng: lng2 },
            eta: etaFormatted,
          });

        this.server.emit('testevent', {
          data: 0,
          users: Array.from(this.users.values()),
        });
      } else {
        lat2 = this.users.get(data.rider_id).lat;
        lng2 = this.users.get(data.rider_id).lng;
        let remaining_distance = this.calculateDistance(
          parseFloat(data.lat),
          parseFloat(data.lng),
          parseFloat(lat2),
          parseFloat(lng2),
        );

        // === Added code by shivendra ===
        const averageSpeed = 8.33; // meters per second (~30 km/h)
        const estimatedTimeInSeconds = Math.round(
          remaining_distance / averageSpeed,
        );
        const etaFormatted = this.formatEta(estimatedTimeInSeconds);
        // === End of added code by shivendra ===

        this.server
          .to(this.users.get(data.customer_id).client_id)
          .emit('getremainingdistance', {
            data: remaining_distance / 1000,
            location: { lat: lat2, lng: lng2 },
            eta: etaFormatted,
          });

        this.server.emit('testevent', {
          data: 0,
          users: Array.from(this.users.values()),
        });
      }
    } catch (err) {
      const newData = new this.testModel({
        feedback: err,
      });
      newData.save();
    }
  }

  // === Added code by shivendra ===
  // Function to calculate distance between two lat/lng points in meters using Haversine formula
  private calculateDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const toRad = (value: number) => (value * Math.PI) / 180;

    const R = 6371000; // Earth's radius in meters
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    return distance; // in meters
  }

  private formatEta(seconds: number): string {
    if (seconds < 60) {
      return `${seconds} seconds`;
    } else {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      if (secs === 0) {
        return `${mins} min`;
      } else {
        return `${mins} min ${secs} seconds`;
      }
    }
  }
  // === End of added code by shivendra ===
}
