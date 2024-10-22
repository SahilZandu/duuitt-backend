import {ConnectedSocket,WebSocketGateway,WebSocketServer,SubscribeMessage,MessageBody,OnGatewayInit,OnGatewayConnection,
  OnGatewayDisconnect,} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable } from '@nestjs/common';
import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Rider } from 'src/riders/entities/rider.schema';
import  {getDistance} from "./LocationService";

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
  @WebSocketServer()
  server: Server;
  constructor(@InjectModel('Rider') private readonly riderModel:Model<Rider>,){}


  private users = new Map();
  private socket:Socket;
  afterInit(server: Server) {
    console.log('WebSocket server initialized00000000');
   
  }
 async handleConnection(client: Socket) {
  

}
  handleDisconnect(client: Socket) {
    console.log("disconnected")
  }
  @SubscribeMessage('update-location')
  async handleUpdateLocation(
    @MessageBody() data: { lat: string; lng: string; fcmToken: string,user_id:string ,user_type},
    @ConnectedSocket() client: Socket,
  ) {

    this.users.set(data.user_id,
        { 
        lat: data.lat,
        lng: data.lng,
        fcmToken: '',
        client_id: client.id,
        user_id:data.user_id,
        type:data.user_type?data.user_type:'unknown'
      });
      // this.server.to(this.users.get("66ec10d66a97b571cbce371c").client_id).emit('get-remaining-distance',{data:999,"location":{lat:"30.9661",lng:"76.5231"}})      
      //    this.server.emit('get-remaining-distance',{data:0,users:
      //      Array.from(this.users.values())})
      //  await this.riderModel.findOneAndUpdate({"_id": new mongoose.Types.ObjectId("66e4098886dc0a26001a75f8")},
      //   {$set:{"current_location":{"lat":"2222","lng":"3333"}}},{new:true});
  }
  @SubscribeMessage('find-nearby-riders')
  async handleFindNearbyRiders(
    @MessageBody() data: { lat: string; lng: string; user_id: string },
  ) {
    const { lat, lng, user_id } = data;
    const nearbyRiders = Array.from(this.users.entries())
      .filter(([id, rider]) =>
         {
            if(rider.type=='rider' && this.haversineDistance(lat, lng, rider.lat, rider.lng)<=5){
               return rider;
            } 
         }
      ).map(([id, rider]) => rider);
        this.server.to(this.users.get(user_id).client_id).emit('near-by-riders', {  data: nearbyRiders });
    }
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
@SubscribeMessage('remove-user')
disconnect(@MessageBody() data: {user_id: string },){
  this.users.delete(data.user_id)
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

@SubscribeMessage('remaining-distance')
 remainingDistance(@MessageBody() data: {lat: string, lng: string,rider_id:string,customer_id,user_type:string}){
  let lat2='',lng2=''
  if(data.user_type=='rider'){
     lat2=this.users.get(data.customer_id).lat;
     lng2=this.users.get(data.customer_id).lng;
     let remaining_distance=getDistance(data.lat,data.lng,lat2,lng2);
       console.log(this.users)
     this.server.to(this.users.get(data.customer_id).client_id).emit('getremainingdistance',
     {data:remaining_distance/1000,"location":{lat:lat2,lng:lng2},"users":this.users.get(data.customer_id).client_id})
    // this.server.emit('getremainingdistance',
    //  {data:remaining_distance/1000,"location":{lat:lat2,lng:lng2,users:
    //         Array.from(this.users.values()),"request-data":data},"test":this.users.get("66dadc2a2e84199b33e50381").client_id})
       
          }  
  
  else{
     lat2=this.users.get(data.rider_id).lat;
     lng2=this.users.get(data.rider_id).lng;
     let remaining_distance=getDistance(data.lat,data.lng,lat2,lng2);
     this.server.to(this.users.get(data.customer_id).client_id).emit('get-remaining-distance',{data:remaining_distance/1000,"location":{lat:lat2,lng:lng2}})
  }
 }  

}




