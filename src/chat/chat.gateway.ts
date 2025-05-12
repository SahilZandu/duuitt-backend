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

  private rooms: Set<string> = new Set(); // A Set to track created rooms

  constructor() {
    // Initialize server here if needed, or ensure server is created in the decorator
  }

  // Method to handle client connection
  handleConnection(client: Socket) {
    console.log(`🔌 Client connected: ${client.id}`);
  }

  // Method to handle client disconnection
  handleDisconnect(client: Socket) {
    console.log(`❌ Client disconnected: ${client.id}`);
  }

  // Method to check if the room exists
  isRoomExists(room: string): boolean {
    return this.rooms.has(room);
  }

  // Method to create a new room
  createRoom(room: string): void {
    if (!this.isRoomExists(room)) {
      this.rooms.add(room);
      console.log(`Room created: ${room}`);
    }
  }

  // Method to join a room
  joinRoom(socket: Socket, room: string): void {
    socket.join(room);
    console.log(`Socket ${socket.id} joined room ${room}`);
  }

  // Method to leave a room
  leaveRoom(socket: Socket, room: string): void {
    socket.leave(room);
    console.log(`Socket ${socket.id} left room ${room}`);
  }

  // Method to send messages in real-time to clients in a room
  sendRealTimeNotification(
    orderId: string,
    senderRole: string,
    message: string,
    riderId: string,
    customerId: string,
  ) {
    const chatRoom = `${orderId}-${riderId}-${customerId}`;

    // Check if the room exists, if not, create it
    if (!this.isRoomExists(chatRoom)) {
      this.createRoom(chatRoom);
    }

    // Emit the message to the clients in the room
    this.server.to(chatRoom).emit('chat-message', {
      senderRole,
      message,
      riderId,
      customerId,
    });

    console.log(`✅ Message sent to room ${chatRoom}`);
  }

  // Subscription to the 'join' event to allow clients to join rooms
  @SubscribeMessage('join')
  handleJoin(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const roomId = data.roomId;
    console.log(`Client ${client.id} is joining room: ${roomId}`);

    if (!this.isRoomExists(roomId)) {
      this.createRoom(roomId); // Create the room if it doesn't exist
    }

    this.joinRoom(client, roomId); // Add client to the room
    console.log(`✅ Client ${client.id} joined room ${roomId}`);
  }

  // Subscription to the 'leave' event to allow clients to leave rooms
  @SubscribeMessage('leave')
  handleLeave(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const roomId = data.roomId;
    console.log(`Client ${client.id} is leaving room: ${roomId}`);

    if (this.isRoomExists(roomId)) {
      this.leaveRoom(client, roomId); // Remove client from the room
      console.log(`✅ Client ${client.id} left room ${roomId}`);
    }
  }

  // Method to handle custom events (like sending a chat message)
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
    console.log(`Received chat message from ${senderRole}: ${message}`);

    // Send the real-time notification to the relevant room
    this.sendRealTimeNotification(
      orderId,
      senderRole,
      message,
      riderId,
      customerId,
    );
  }

  // Optional: Send notification to a specific user
  sendNotificationToUser(userSocketId: string, message: string) {
    this.server.to(userSocketId).emit('notification', { message });
    console.log(`✅ Notification sent to socket ${userSocketId}`);
  }
}
