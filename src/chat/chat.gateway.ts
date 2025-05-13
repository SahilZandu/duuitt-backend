import { Injectable } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@Injectable()
@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  // Room registry
  private rooms: Set<string> = new Set();

  handleConnection(client: Socket) {
    console.log(`🔌 Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`❌ Client disconnected: ${client.id}`);
  }

  isRoomExists(room: string): boolean {
    return this.rooms.has(room);
  }

  createRoom(room: string): void {
    if (!this.isRoomExists(room)) {
      this.rooms.add(room);
      console.log(`📁 Room created: ${room}`);
    }
  }

  joinRoom(socket: Socket, room: string): void {
    socket.join(room);
    console.log(`✅ Socket ${socket.id} joined room ${room}`);
  }

  leaveRoom(socket: Socket, room: string): void {
    socket.leave(room);
    console.log(`👋 Socket ${socket.id} left room ${room}`);
  }

  // This method assumes users are already joined to the room
  sendRealTimeNotification(
    orderId: string,
    senderRole: string,
    message: string,
    riderId: string,
    customerId: string,
  ) {
    const chatRoom = `${orderId}-${riderId}-${customerId}`;

    if (!this.isRoomExists(chatRoom)) {
      this.createRoom(chatRoom); // only tracks room existence
    }

    // Emit message to all sockets in the room
    this.server.to(chatRoom).emit('chat-message', {
      senderRole,
      message,
      riderId,
      customerId,
    });

    console.log(`📨 Message sent to room ${chatRoom}`);
  }

  @SubscribeMessage('join')
  handleJoin(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const roomId = data.roomId;
    console.log(`🛎️ Client ${client.id} joining room: ${roomId}`);

    if (!this.isRoomExists(roomId)) {
      this.createRoom(roomId);
    }

    this.joinRoom(client, roomId);
  }

  @SubscribeMessage('leave')
  handleLeave(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const roomId = data.roomId;

    if (this.isRoomExists(roomId)) {
      this.leaveRoom(client, roomId);
    }
  }

  @SubscribeMessage('chat-message')
  handleChatMessage(
    @MessageBody()
    data: {
      message: string;
      senderRole: string;
      orderId: string;
      riderId: string;
      customerId: string;
    },
    @ConnectedSocket() client: Socket,
  ) {
    const { message, senderRole, orderId, riderId, customerId } = data;
    const chatRoom = `${orderId}-${riderId}-${customerId}`;

    console.log(`💬 Received chat message from ${senderRole}: ${message}`);

    if (!this.isRoomExists(chatRoom)) {
      this.createRoom(chatRoom);
    }

    // Optional: Force client to join room if needed
    this.joinRoom(client, chatRoom);

    this.sendRealTimeNotification(
      orderId,
      senderRole,
      message,
      riderId,
      customerId,
    );
  }

  sendNotificationToUser(userSocketId: string, message: string) {
    this.server.to(userSocketId).emit('notification', { message });
    console.log(`📣 Notification sent to socket ${userSocketId}`);
  }
}
