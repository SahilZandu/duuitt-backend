import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { io, Socket } from 'socket.io-client';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Injectable()
export class ClientService  implements OnModuleInit, OnModuleDestroy{
  private socket: Socket;
  constructor() {
    // Initialize the WebSocket client
    // this.socket = io('http://localhost:3000'); // Replace with your WebSocket server URL
  }

    initialize(){
      this.socket = io('http://localhost:3000');
      this.socket.on('connect', () => {
        console.log('client Connected to WebSocket server ');
      });
     
      this.socket.on('disconnect', () => {
        console.log('Disconnected from WebSocket server');
      });
  
      this.socket.on('message', (message) => {
        console.log('Received yessss:', message);
      });
         
    

    }
  onModuleInit() {

  }
  


  onModuleDestroy() {
    this.socket.disconnect();
   
    console.log('Disconnected from WebSocket server');
  }

  sendMessage() {
    let channel='myparcelchannel';
    let message='my broadcasted message';
    this.socket.emit('message', { channel, message });
   // console.log(`Message sent to channel ${channel}: ${message}`);
  }

  joinChannel(channel: string) {
    this.socket.emit('joinChannel', channel);
   // console.log(`Joined channel ${channel}`);
  }

  leaveChannel(channel: string) {
    this.socket.emit('leaveChannel', channel);
    console.log(`Left channel ${channel}`);
  }

  create(createClientDto: CreateClientDto) {
    return 'This action adds a new client';
  }

  findAll() {
    this.initialize();
    this.joinChannel("myparcelchannel");
    this.sendMessage();
    return `This action returns all client`;
  }

  findOne(id: number) {
    return `This action returns a #${id} client`;
  }

  update(id: number, updateClientDto: UpdateClientDto) {
    return `This action updates a #${id} client`;
  }

  remove(id: number) {
    return `This action removes a #${id} client`;
  }
}
