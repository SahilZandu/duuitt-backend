import {ConnectedSocket,WebSocketGateway,WebSocketServer,SubscribeMessage,MessageBody,OnGatewayInit,OnGatewayConnection,
  OnGatewayDisconnect,} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable } from '@nestjs/common';
import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Rider } from 'src/riders/entities/rider.schema';

@Injectable()
@WebSocketGateway({
  cors: {
    origin: '*', // Allow all origins (for development; restrict in production)
    methods: ['GET', 'POST'],
    credentials: true,
  },
})

export class LocationGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  constructor(@InjectModel('Rider') private readonly riderModel:Model<Rider>,){}
  @WebSocketServer()
  server: Server;

  private riders = new Map();
  private socket:Socket;
  afterInit(server: Server) {
    console.log('WebSocket server initialized00000000');
   
  }
 async handleConnection(client: Socket) {
  //   let data =await this.riderModel.findOneAndUpdate(
  //     {"_id": new mongoose.Types.ObjectId("66e4098886dc0a26001a75f8")},
  //   {$set:{"first_name":"basha22"}},{new:true});
  //   let data2 = await this.riderModel.find({"_id":new mongoose.Types.ObjectId("66e4098886dc0a26001a75f8")});
  // console.log("yeeee",data2);

    }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
    this.riders.delete(client.id); // Clean up rider data on disconnect
  }
  @SubscribeMessage('update-location')
  async handleUpdateLocation(
    @MessageBody() data: { lat: string; lng: string; fcmToken: string,user_id:string },
    @ConnectedSocket() client: Socket,
  ) {
    this.riders.set(data.user_id,
        { 
        lat: data.lat,
        lng: data.lng,
        fcmToken: '',
        client_id: client.id
      });
       await this.riderModel.findOneAndUpdate({"_id": new mongoose.Types.ObjectId("66e4098886dc0a26001a75f8")},
        {$set:{"current_location":{"lat":"2222","lng":"3333"}}},{new:true});
  }

  @SubscribeMessage('findNearbyRiders')
  async handleFindNearbyRiders(
    @MessageBody() data: { lat: string; lng: string; user_id: string },
  ) {
    const { lat, lng, user_id } = data;

    const nearbyRiders = Array.from(this.riders.entries())
      .filter(([id, rider]) =>
        this.haversineDistance(lat, lng, rider.latitude, rider.longitude) <= 5, // 5 km
      ).map(([id, rider]) => rider);
      this.server.to(user_id).emit('nearbyRiders', { lat, lng, riders: nearbyRiders });
  }
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private haversineDistance(lat1: string, lon1: string, lat2: string, lon2: string): number {
    const R = 6371; // Radius of the Earth in km
    const dLat = this.toRadians(Number(lat2) - Number(lat1));
    const dLon = this.toRadians(Number(lon2) - Number(lon1));
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(Number(lat1))) * Math.cos(this.toRadians(Number(lat2))) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  }
}




