import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  WebSocketServer,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { Chat } from 'src/order/schema/chat.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose,{ Model } from 'mongoose';
@WebSocketGateway()
export class ChatGateway {
  @WebSocketServer()
  server: Server;
  constructor(

    @InjectModel('Chat') private readonly chatModel:Model<Chat>,
  ){

  }
  private userRooms = new Map();

  afterInit(server: Server) {
    console.log('ChatGateway initialized');
  }

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  } 
  @SubscribeMessage('join-room')
  async handleJoinChat(@ConnectedSocket() client: Socket ,@MessageBody() data:{order_id:string,customer_id:string,rider_id:string,user_type:string}) {
    client.join(data.order_id);
    let chat=await this.chatModel.find({"_id":new mongoose.Types.ObjectId(data.order_id)})
    this.server.to(data.order_id).emit('roomJoined', {
                message: `Client     ${client.id}    has joined the room ${data.order_id}`,
                roomName: data.order_id,
                chat:chat
              }); 
  }
  @SubscribeMessage('sendMessage')
  handleSendMessage(@ConnectedSocket() client: Socket, @MessageBody() data: { order_id: string; message: string ,from:string,to_id:string}) {
    const roomName = data.order_id;
    //  console.log(data)
    let output=this.server.to(data.order_id).emit('chat-message', {
      data: data.message,
      from: client.id,
    });

    if(output){
       try{
        let chat= new this.chatModel({
          order_id:new mongoose.Types.ObjectId(data.order_id),
          sender_id:new mongoose.Types.ObjectId(data.from),
          receiver_id:new mongoose.Types.ObjectId(data.to_id),
          message:data.message
         })
         chat.save();

        }
       catch(err){
         console.log(err)
       }

       
    }
  }
  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(client: Socket, roomName: string) {
    client.leave(roomName);
    console.log(`${client.id} left room: ${roomName}`);
  }
}
