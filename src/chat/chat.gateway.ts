import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatMessage, ChatMessageModel } from './schemas/chat.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ChatGateway {
  @WebSocketServer()
  server: Server;

  constructor(
    @InjectModel(ChatMessageModel.modelName)
    private chatModel: Model<ChatMessage>,
  ) {}

  afterInit() {
    console.log('✅ ChatGateway initialized');
  }

  handleConnection(client: Socket) {
    console.log(`🔌 Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`❌ Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join-room')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { order_id: string },
  ) {
    client.join(data.order_id);
    console.log(`📥 Client ${client.id} joined room: ${data.order_id}`);

    const chat = await this.chatModel.findOne({
      orderId: data.order_id,
    });

    this.server.to(data.order_id).emit('roomJoined', {
      message: `Client ${client.id} joined room ${data.order_id}`,
      chat,
    });
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      order_id: string;
      message: string;
      from: string;
      to_id: string;
      senderRole: string;
    },
  ) {
    const newMessage = {
      message: data.message,
      senderRole: data.senderRole,
      seen: false,
      timestamp: new Date(),
    };

    const chat = await this.chatModel.findOneAndUpdate(
      { orderId: data.order_id },
      { $push: { messages: newMessage } },
      { new: true, upsert: true },
    );

    console.log(`💬 Message saved to DB for room ${data.order_id}`);

    this.server.to(data.order_id).emit('chat-message', {
      from: client.id,
      message: data.message,
      senderRole: data.senderRole,
    });

    console.log(`📤 chat-message emitted to room ${data.order_id}`);
  }

  @SubscribeMessage('leave-room')
  handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { order_id: string },
  ) {
    client.leave(data.order_id);
    console.log(`👋 Client ${client.id} left room ${data.order_id}`);
  }

  async sendRealTimeNotification(
    orderId: string,
    senderRole: string,
    message: string,
    riderId: string,
    customerId: string,
  ) {
    console.log(`📣 Sending real-time message to room ${orderId}`, {
      senderRole,
      message,
      riderId,
      customerId,
    });

    this.server.to(orderId).emit('chat-message', {
      senderRole,
      message,
      riderId,
      customerId,
    });

    console.log(`✅ chat-message emitted to room ${orderId}`);
  }
}
