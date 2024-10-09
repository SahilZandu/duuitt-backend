
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import {RidersService} from "src/riders/riders.service"
import { CurrentLocation } from 'src/riders/dto/current-location.dto';
import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { Req } from '@nestjs/common';
@WebSocketGateway()
export class RiderGateway  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  constructor( private riderService: RidersService) {}
  afterInit(server: Server) {
    console.log('WebSocket initialized!', server );
  }

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('message')
  handleMessage(client: Socket, payload: { message: string }): void {
    this.server.emit('message', payload); // Broadcast the message to all connected clients
  }
  @SubscribeMessage('location')
  handleLocation(client: Socket, payload: { lat: string; lng: string }, @Req()  request:any): void {
    this.riderService.updateLocation(request.user.id,payload)
  }
}
