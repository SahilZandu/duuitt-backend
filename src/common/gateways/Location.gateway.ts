import {ConnectedSocket,WebSocketGateway,WebSocketServer,SubscribeMessage,MessageBody,OnGatewayInit,OnGatewayConnection,
  OnGatewayDisconnect,} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable ,Inject} from '@nestjs/common';
import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { Rider } from 'src/riders/entities/rider.schema';
import  {getDistance} from "./LocationService";
import { Test } from 'src/test/entities/test.entity';

@Injectable()
@WebSocketGateway({cors:true})

export class LocationGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;
  constructor(@InjectModel('Rider') private readonly riderModel:Model<Rider>,
  @Inject('FIREBASE_CUSTOMER') private readonly firebaseCustomer,
  @Inject('FIREBASE_RIDER') private readonly firebaseRider,
  @InjectModel('Test') private readonly testModel:Model<Test>
){}
  private users = new Map();
  private socket:Socket;
  afterInit(server: Server) {
  }
 async handleConnection(client: Socket) {
  }
  handleDisconnect(client: Socket) {
    console.log("disconnected")
  }
  @SubscribeMessage('update-location')
   handleUpdateLocation(
    @MessageBody() data: { lat: string, lng: string; fcm_token: string,user_id:string ,
      user_type:string, status:string},
    @ConnectedSocket() client: Socket,
  ) {
      if(this.users.get(data.user_id)){
         let user=this.users.get(data.user_id)
          user.lat=data.lat
          user.lng=data.lng,
          user.client_id=client.id,
          user.user_id=data.user_id
          //user.tracking_id=user.tracking_id?user.tracking_id:[]
          //user.status=data.status
        }
      else{
        this.users.set(data.user_id,
          { 
          lat: data.lat,
          lng: data.lng,
          client_id: client.id,
          user_id:data.user_id,
          type:data.user_type?data.user_type:'unknown',
          status:'available',
          fcm_token: data.fcm_token,
          tracking_id:[],
        });
      }  
         this.server.emit('testevent',{data:0,users:
           Array.from(this.users.values())})
           const newData = new this.testModel({
            feedback:Array.from(this.users.values())//rider.toString(),
         });
          newData.save();    
      //  await this.riderModel.findOneAndUpdate({"_id": new mongoose.Types.ObjectId("66e4098886dc0a26001a75f8")},
      //   {$set:{"current_location":{"lat":"2222","lng":"3333"}}},{new:true});
      
    }

    @SubscribeMessage('update-user-type')
    async updateUserType(@MessageBody() data: { lat: string; lng: string; user_id: string,user_type }){
      
       let udata= this.users.get(data.user_id);
         udata.user_type=data.user_type 
      }


  @SubscribeMessage('find-nearby-riders')
  async handleFindNearbyRiders(
    @MessageBody() data: { lat: string; lng: string; user_id: string,order_id:string,refresh:string },
  ){
    const { lat, lng, user_id } = data;
    if(data.refresh=='refresh'){
      this.users.forEach((rider, user_id) => {
        if (rider.tracking_id.includes(data.order_id)) {
          rider.tracking_id = rider.tracking_id.filter(id => id !== data.order_id);
        }
      });
        //   const newData = new this.testModel({
        //     feedback:{"after removing order in case of refesh":Array.from(this.users.values())}//rider.toString()
        //  });
        //  newData.save();           
      }
    const nearbyRiders = Array.from(this.users.entries())
      .filter(([id, rider]) =>
         {
            if(rider.type=='rider'   && this.haversineDistance(lat, lng, rider.lat, rider.lng)<=5){
              return rider;
            } 
         }
      ).map(([id, rider]) => rider);
          this.server.emit('testevent',{data:0,users:
           Array.from(this.users.values())})
           
      try{
          const transformedData = nearbyRiders.map(item => ({
            geo_location: {
              lat: item.lat,
              lng: item.lng
            },
            rider_id: item.user_id
          }));
          const newData2 = new this.testModel({
            feedback:{"nearby riders":nearbyRiders,
                     "emit-to":this.users.get(user_id).client_id,
                     "transformed-data":transformedData
            }//rider.toString()
         });
         newData2.save();
       let riders=await  this.server.to(this.users.get(user_id).client_id).emit('near-by-riders', {  data: transformedData });
       
       let d = nearbyRiders.map((item)=>{
         if(!item.tracking_id.include(data.order_id)){
             return item
         }
        if (Array.isArray(item.tracking_id)) {
          if (!item.tracking_id.includes(data.order_id)) {
              return {
                  ...item,
                  tracking_id: [...item.tracking_id, data.order_id] // Create a new array with the new order_id
              };
          }
      } 
      else {
          return {
              ...item,
              tracking_id: [data.order_id] // Create a new tracking_id array with the order_id
          };
      }
        })

       const newData3 = new this.testModel({
        feedback:{"notifications send to these riders":d}//rider.toString()
     });
       newData3.save();
        this.sendNotificationsToRiders(d);
       //       const tokens = nearbyRiders.map(item => item.fcm_token).filter(token => token !== undefined);
    //    const newData = new this.testModel({
    //     feedback:tokens//rider.toString(),
    //  });
    //  newData.save();   
  //    const newData1 = new this.testModel({
  //     feedback:"finf nearby rider "//riders//rider.toString(),
  //  });
  //  newData1.save();   
      //  const response = await this.firebaseRider.messaging().sendEachForMulticast({
      //       notification: {
      //         title: 'New Order Available',
      //         body: 'You have a new order to pick up. Please check the details in your rider dashboard',
      //       },
      //       data:{"route":"homeRefresh"},
      //       tokens,
      //       //data: payload.data, // Optional additional data
      //     });
      // console.log(response);     

 
      // console.log(response);
    //    nearbyRiders.map((rider)=>{
    //       rider.route="homeRefresh"
    //       const message = {
    //         notification: {
    //           title: 'New Order Available',
    //           body: 'You have a new order to pick up. Please check the details in your rider dashboard',
    //         },
    //         token:rider.token,//"dBq3JpYUKYcJ74uC9TkAdq:APA91bGx9BR4iIFtaLY4_o4FCd7DFdT5NiHmwAlUexiitRahI2nx_tiKA47DbhS83wXRPLcSXdHlgFO9mq9E2kHTPZkbAASWMM1YInYSTeh0Si09LT1dJdg",
    //         data:{"notification_data":JSON.stringify(rider)},
    //       }; 
    //     //   const newData = new this.testModel({
    //     //     feedback:"hello"//rider.toString()
    //     //  });
    //      //newData.save();
    //       if(rider.fcm_token || 1==1){
    // //   try{
    // //   this.firebaseRider.messaging().send(message)
    // //   .then((data)=>{
    // //     const newData = new this.testModel({
    // //       feedback:data
    // //   });
    // //   newData.save();
    // //   }).catch((err)=>{
    // //     const newData = new this.testModel({
    // //       feedback:err
    // //   });
    // //   newData.save();
    // //   });
    // // }
    // // catch(err){
    // //   let data=err.toString();
    // //   const newData = new this.testModel({
    // //     feedback:err
    // //   });
    // //   newData.save();
    // // }
            

    //       }
    //     })
      }
      catch(err){
  // console.log("hello",err);
//   const newData = new this.testModel({
//     feedback:err//rider.toString()
//  });
//  newData.save();
      }
    }
   private async  sendNotificationsToRiders(riders: Array<any>) {
    const newData = new this.testModel({
      feedback:"inside notification"//rider.toString()
   });
   newData.save();
      const notificationPromises = riders.map(async (item) => {
        if(item){
          var message: any = {
            notification: {
                title: 'New Order Available',
                body: 'You have a new order to pick up. Please check the details in your rider dashboard',
  
            },
            token: item.fcm_token,
            data: { "route": "homeRefresh" },
          };
          try {
            let d = await this.firebaseRider.messaging().send(message);
    const newData = new this.testModel({
      feedback:d//rider.toString()
   });
   newData.save();
  
          } catch (err) {
            //let d = await this.firebaseRider.messaging().send(message);
    const newData = new this.testModel({
      feedback:err//rider.toString()
   });
   newData.save();
          }
        }
      });
      await Promise.all(notificationPromises);
    }
    
  




    
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
@SubscribeMessage('remove-user')
disconnect(@MessageBody() data: {user_id: string },){
  this.users.delete(data.user_id)
  this.server.emit('testevent',{data:0,users:
    Array.from(this.users.values())})
}
  private haversineDistance(lat1: string, lon1: string, lat2: string, lon2: string): number {
    const newData2 = new this.testModel({
      feedback:{
               "lat1-data":lat1,
               lat2:lat2,
               lon1:lon1,
               lon2:lon2
      }//rider.toString()
   });
   newData2.save();
    const R = 6371; // Radius of the Earth in km
    const dLat = this.toRadians(Number(lat2) - Number(lat1));
    const dLon = this.toRadians(Number(lon2) - Number(lon1));
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(Number(lat1))) * Math.cos(this.toRadians(Number(lat2))) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const newData3 = new this.testModel({
      feedback:{
               "distance":R * c,
              
      }//rider.toString()
   });
   newData3.save();
    return R * c; // Distance in km
  }
@SubscribeMessage('remaining-distance')
 remainingDistance(@MessageBody() data: {lat: string, lng: string,rider_id:string,customer_id,user_type:string}){
  let lat2='',lng2=''
  try{
    if(data.user_type=='rider'){
      lat2=this.users.get(data.customer_id).lat;
      lng2=this.users.get(data.customer_id).lng;
      let remaining_distance=getDistance(data.lat,data.lng,lat2,lng2);
      this.server.to(this.users.get(data.rider_id).client_id).emit('getremainingdistance',
      {data:remaining_distance/1000,"location":{lat:lat2,lng:lng2}})
    //   const newData = new this.testModel({
    //     feedback:"remaining-diatance for rider-----"+remaining_distance//rider.toString(),
    //  });
    //  newData.save();     
    //  this.server.emit('testevent',{data:0,users:
    //   Array.from(this.users.values())}) 
    }  
   else{
      lat2=this.users.get(data.rider_id).lat;
      lng2=this.users.get(data.rider_id).lng;
     //  console.log(data,lat2,lng2);
      let remaining_distance=getDistance(data.lat,data.lng,lat2,lng2);
    //   console.log("remaining-diatance-----",remaining_distance,this.users.get(data.customer_id));
    //   const newData = new this.testModel({
    //     feedback:"remaining-diatance for customer-----"+remaining_distance//rider.toString(),
    //  });
    //  newData.save();
      let d=this.server.to(this.users.get(data.customer_id).client_id).emit('getremainingdistance',{
       data:remaining_distance/1000,"location":{lat:lat2,lng:lng2}})
    //    const newData1 = new this.testModel({
    //     feedback:"output for customer-----"+d//rider.toString(),
    //  });
    //  newData1.save();
    //  this.server.emit('testevent',{data:0,users:
    //   Array.from(this.users.values())})
      }
  }
  catch(err){
  //   const newData = new this.testModel({
  //     feedback:err//rider.toString(),
  //  });
  //  newData.save();  
  //  this.server.emit('testevent',{data:0,users:err}) 

  }

 }  

@SubscribeMessage('send-notification')
async updateOrderStatus(@MessageBody() body:{user_id:string,send_notification_to:string, order_status:string}){
//'accepted','arrive_to_pick','picked','arrived_to_destination', 'rejected', 'completed',"cancelled"
var message = {
  notification: {
    title: null,
    body: null,
  },
  token:null,
};
switch(body.order_status){
    case 'accepted':
      this.users.set(body.user_id,{status:"occupied"});
      message.notification.title='Order accepted'
      message.notification.body="Your order have been accepted"
      message.token=this.users.get(body.user_id).fcm_token
      this.firebaseCustomer.messaging().send(message);
      break;
    case 'picked':
      message.notification.title='Order picked'
      message.notification.body="Your order have been picked"
      message.token=this.users.get(body.user_id).fcm_token
      this.firebaseCustomer.messaging().send(message);
      break;
    case 'arrived_to_destination':
      message.notification.title='Order arrived to destination'
      message.notification.body="Your order reached at destination"
      message.token=this.users.get(body.user_id).fcm_token
      this.firebaseCustomer.messaging().send(message);
      break;

    case 'cancelled':
      
      break;
    case 'completed':
      message.notification.title='Order completed'
      message.notification.body="Your order is completed"
      message.token=this.users.get(body.user_id).fcm_token
      this.firebaseCustomer.messaging().send(message);
      break;       

  } 

}
@SubscribeMessage('rider-accept-order')
async addOrder(@MessageBody() body:{rider_id:string,customer_id:string,order_id:string}){
  let user= this.users.get(body.customer_id);
  let output = user.trackng_id.find(order => order.order_id === body.order_id);
    if(output){
       output.rider_id=body.rider_id
    }
}

@SubscribeMessage('update-fcm-token')
 updateFcmToken(@MessageBody() data:{user_id:string,fcm_token:string,user_type:string}){
  this.users.set(data.user_id,
    { 
    fcm_token: data.fcm_token,
    type:data.user_type
  });

}
@SubscribeMessage('update-rider-status')   
updateRiderStatus(@MessageBody() data:{user_id:string,status:string}){
  let user=this.users.get(data.user_id)
  if(data.status=='available'){
    if(user.tracking_id.length==0){
        user.status='available'
    }
  }
  else{
     user.status='occupied'
  }
}

@SubscribeMessage('remove-tracking-id')
removeTrackingId(@MessageBody() data:{user_id:string,order_id:string}){
  let user=this.users.get(data.user_id)
  user.tracking_id = user.tracking_id.filter(id => id !== 1);
  this.users.set(data.user_id, user);
}

@SubscribeMessage('remove-all-users')
removeAllUsers(){
  this.users.clear();
  this.server.emit('testevent',{data:0,users:
    Array.from(this.users.values())})
}

}




