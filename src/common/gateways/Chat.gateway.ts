import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  WebSocketServer,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway()
export class ChatGateway {
  @WebSocketServer()
  server: Server;
  private userRooms = new Map();

  afterInit(server: Server) {
    console.log('ChatGateway initialized');
  }

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  } 
  @SubscribeMessage('join-room')
  handleJoinChat(@ConnectedSocket() client: Socket ,@MessageBody() data:{order_id:string,customer_id:string,rider_id:string,user_type:string}): void {
    client.join(data.order_id);
    this.server.to(data.order_id).emit('roomJoined', {
                message: `Client     ${client.id}    has joined the room ${data.order_id}`,
                roomName: data.order_id,
              }); 
    // if(!this.userRooms.get(data.order_id)){
    //     if(data.user_type=="customer"){
    //       this.userRooms.set(data.order_id, 
    //         {
    //           customer_id:data.customer_id,
    //           rider_id:data.rider_id,
    //           // user_type:data.user_type,
    //           customer_client_id:client.id,
    //           rider_client_id:''
    //         }); 
    //         this.server.emit("chat-user",Array.from(this.userRooms.values()))  
    //         client.join(data.order_id);          
    //         this.server.to(data.order_id).emit('roomJoined', {
    //           message: `Client     ${client.id}    has joined the room ${data.order_id}`,
    //           roomName: data.order_id,
    //         }); 
    //         console.log("client-rooms ",client.rooms)  
    //       }
    //     else{
          
    //       this.userRooms.set(data.order_id, 
    //         {
    //           customer_id:data.customer_id,
    //           rider_id:data.rider_id,
    //           // user_type:data.user_type,
    //           customer_client_id:'',
    //           rider_client_id:client.id
    //         });
    //         this.server.emit("chat-user",Array.from(this.userRooms.values())) 
    //         client.join(data.order_id);  
    //         this.server.to(data.order_id).emit('roomJoined', {
    //           message: `Client     ${client.id}    has joined the room ${data.order_id}`,
    //           roomName: data.order_id,
    //         });  
    //         console.log("client-rooms ",client.rooms)       
    //     }
    // }
    // else{
    //   let udata=this.userRooms.get(data.order_id)
    //     if(udata){
    //         if(data.user_type=='customer' && udata.customer_client_id==''){
    //             udata.customer_client_id=client.id
    //             udata.customer_id=data.customer_id
    //             this.server.emit("chat-user",Array.from(this.userRooms.values())) 
    //             client.join(data.order_id);
    //             this.server.to(data.order_id).emit('roomJoined', {
    //               message: `Client     ${client.id}    has joined the room ${data.order_id}`,
    //               roomName: data.order_id,
    //             });  
    //             console.log("client-rooms ",client.rooms) 
    //           }
    //         else{
    //           udata.rider_client_id=client.id
    //           udata.rider_id=data.rider_id
    //           this.server.emit("chat-user",Array.from(this.userRooms.values())) 
    //           client.join(data.order_id);
    //           this.server.to(data.order_id).emit('roomJoined', {
    //             message: `Client     ${client.id}    has joined the room ${data.order_id}`,
    //             roomName: data.order_id,
    //           });  
    //           console.log("client-rooms ",client.rooms) 
    //         }
    //     }
    // }
  }
  @SubscribeMessage('sendMessage')
  handleSendMessage(@ConnectedSocket() client: Socket, @MessageBody() data: { order_id: string; message: string }) {
    const roomName = data.order_id;
    //  console.log(data)
    let output=this.server.to(data.order_id).emit('chat-message', {
      data: data.message,
      from: client.id,
    });
  }
  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(client: Socket, roomName: string) {
    client.leave(roomName);
    console.log(`${client.id} left room: ${roomName}`);
  }
}
