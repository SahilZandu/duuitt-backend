import { Injectable ,OnModuleInit} from '@nestjs/common';
import {ConnectedSocket,WebSocketGateway,WebSocketServer,SubscribeMessage,MessageBody,OnGatewayInit,OnGatewayConnection,
  OnGatewayDisconnect,} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
@Injectable()
@WebSocketGateway({
  cors: {
    origin: '*', // Adjust this for production
  },
})
export class LocationService {
  @WebSocketServer()
  server: Server;
  private client;
  private logger: Logger = new Logger('Location Logger');

  afterInit(server: Server) {
    this.logger.log('WebSocket server initialized in location ');
  }

  handleConnection(client: Socket) {
    this.client=client;
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }
  @SubscribeMessage('joinChannel')
  handleJoinChannel(@MessageBody() channel: string, client: Socket) {
    this.client.join(channel);
    console.log(`Client ${this.client.id} joined channel ${channel}`);
  }
  @SubscribeMessage('message')
  handleMessage(@MessageBody() payload: { channel: string; message: string }): void {
    
    this.server.to(payload.channel).emit('message', payload.message);
    this.logger.log(`message received by ${this.client.id}: ${payload.message}`);
    ///this.server.emit('message', message); // Broadcast message to all clients
  }

}
