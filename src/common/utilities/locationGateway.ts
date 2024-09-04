import {ConnectedSocket,WebSocketGateway,WebSocketServer,SubscribeMessage,MessageBody,OnGatewayInit,OnGatewayConnection,
    OnGatewayDisconnect,} from '@nestjs/websockets';
  import { Server, Socket } from 'socket.io';
  import { Injectable } from '@nestjs/common';
  
  @Injectable()
  @WebSocketGateway()

  export class LocationGateway
    implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
  {
    @WebSocketServer()
    server: Server;
  
    private riders = new Map<string, { latitude: number; longitude: number; fcmToken: string }>();
//    private socket;
    afterInit(server: Server) {
      console.log('WebSocket server initialized00000000');
     
    }
    handleConnection(client: Socket) {
      // this.socket=client;  
      // setInterval(()=>{
      //   this.handleUpdateLocation({latitude:1,longitude:2,fcmToken:"hello"},client)
      //         }, 5000);
      console.log(` +++++++++++++++++++++++++++++Client connected: ${client.id}`);
    }
  
    handleDisconnect(client: Socket) {
      console.log(`Client disconnected: ${client.id}`);
      this.riders.delete(client.id); // Clean up rider data on disconnect
    }
    @SubscribeMessage('updateLocation')
    handleUpdateLocation(
      @MessageBody() data: { latitude: number; longitude: number; fcmToken: string },
      @ConnectedSocket() client: Socket,
    ) {
         console.log("hello updating user location");
      //this.riders.set(client.id, data);
      //console.log(`Location updated for rider ${client.id}: ${data}`);
    }
  
    @SubscribeMessage('findNearbyRiders')
    async handleFindNearbyRiders(
      @MessageBody() data: { userLat: number; userLon: number; userId: string },
    ) {
      const { userLat, userLon, userId } = data;
  
      const nearbyRiders = Array.from(this.riders.entries())
        .filter(([id, rider]) =>
          this.haversineDistance(userLat, userLon, rider.latitude, rider.longitude) <= 5, // 5 km
        )
        .map(([id, rider]) => rider);
  
      console.log('Nearby riders:', nearbyRiders);
  
      // Notify the user with nearby riders data
      this.server.to(userId).emit('nearbyRiders', { userLat, userLon, riders: nearbyRiders });
    }
  
    private toRadians(degrees: number): number {
      return degrees * (Math.PI / 180);
    }
  
    private haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
      const R = 6371; // Radius of the Earth in km
      const dLat = this.toRadians(lat2 - lat1);
      const dLon = this.toRadians(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c; // Distance in km
    }

    
    
  }
  



  