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
  handleJoinChat(client: Socket,data:{order_id:string,customer_id:string,rider_id:string,user_type:string}): void {
    client.join(data.order_id);
    if(!this.userRooms.get(data.order_id)){
        if(data.user_type=="customer"){
          this.userRooms.set(data.order_id, 
            {
              customer_id:data.customer_id,
              rider_id:data.rider_id,
              // user_type:data.user_type,
              customer_client_id:client.id,
              rider_client_id:''
            }); 
        }
        else{
          this.userRooms.set(data.order_id, 
            {
              customer_id:data.customer_id,
              rider_id:data.rider_id,
              // user_type:data.user_type,
              customer_client_id:'',
              rider_client_id:client.id
            });
        }
    }
    else{
      let udata=this.userRooms.get(data.order_id)
        if(udata){
            if(data.user_type=='customer' && udata.customer_client_id==''){
                udata.customer_client_id=client.id
            }
            else{
              udata.rider_client_id=client.id
            }
        }
    }
  }
  @SubscribeMessage('message')
  handleMessage(order_id:string, from:string, payload: any){

  }
}
