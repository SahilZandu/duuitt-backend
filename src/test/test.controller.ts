import { Controller, Get, Post, Body, Patch, Param, Delete,Inject } from '@nestjs/common';
import { TestService } from './test.service';
import { CreateTestDto } from './dto/create-test.dto';
import { UpdateTestDto } from './dto/update-test.dto';
import * as admin from 'firebase-admin';
import { Public } from 'src/common/decorators/public.decorator';
import {FIREBASE_SERVICE_ACCOUNT_PATH,firebaseConfig} from "../common/utilities/firebase"
import { LocationGateway } from 'src/common/utilities/locationGateway';
@Controller('test')
export class TestController {
  constructor(
    
    private readonly testService: TestService,
    @Inject('FIREBASE_CUSTOMER') private readonly firebaseCustomer,
    private readonly location:LocationGateway
  ) {
    // admin.initializeApp({
    //   credential: admin.credential.cert({
    //     projectId: "duuittcustomerapp",
    //     clientEmail: "dooitt31@gmail.com",
    //     privateKey: "SFv6lk70BOE88wkaou9mN-0L0y_birv-dUu6BOuAL3Q",
    //   }),
    // })
   // const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
//const serviceAccount = require(path.join(__dirname, '../serviceAccountKey.json'));

// const firebaseCredentials = FIREBASE_SERVICE_ACCOUNT_PATH;
// admin.initializeApp({
//   credential: admin.credential.cert({
//     projectId: firebaseCredentials.project_id,
//     clientEmail: firebaseCredentials.client_email,
//     privateKey: firebaseCredentials.private_key?.replace(/\\n/g, "\n"),
//   }),
//   // databaseURL: process.env.FIREBASE_DATABASE_URL,
// });
  }
    @Public()
    @Get('message')
    async sendNotification() {
      const message = {
        notification: {
          title: 'Test Notification',
          body: 'This is a test notification from the backend!',
        },
        //token:"cbuzxxNPKmAPMeSMHzcGZ7:APA91bG7uIKYp-PDK4ST33JO6Ft1OjxbRl6MJjG5YrSxKjz1mPWbtWPbPg11JqEdRRBu_7sM8OaX1HaIqvI1cZkZenmBfkdxlZcUNiTHWv2MMOe0g81Ns08",
         token:'f3ORgaYFQlWJ5N6NTwcLOu:APA91bHqC60c7i0ZsHGfSpJxsxfC3qQo1ODyYUChY4_8Oxqo8RLQ8EhZNFZp7jM8Wu65t-YQ6Ia-li10vtBzOt1UyFVHTgljtZ8cW-UPk9InC7HIowAPP0d2enrs9B2CQtDpfG_zTMyt'
      };
      try{
        let data= await this.firebaseCustomer.messaging().send(message);
        return {
            statusCode:200,
            data:data,
            status:"success",
            message:"message"
        }
      }
      catch(error){
         console.log(error);
      }

    }
    
  @Post()
  create(@Body() createTestDto: CreateTestDto) {
    return this.testService.create(createTestDto);
  }

  @Get()
  findAll() {
    return this.testService.findAll();
  }
  // @Public()
  // @Get(':id')
  // findOne(@Param('id') id: string) {
  //   return this.testService.findOne(+id);
  // }

  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updateTestDto: UpdateTestDto) {
  //   return this.testService.update(+id, updateTestDto);
  // }

  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.testService.remove(+id);
  // }
  @Public()
  @Get('check')
  async check() {
    //console.log("check method",this.location.server.emit('remove-tracking-id',{}));
    try{
      let data=await this.location.server.emit('remove-tracking-id', {"user_id":123,
      order_id:1234
      });
       console.log("data--",data);
      return {
        statusCode:200,
        data:data,
        status:"success",
        message:"test"
      }  
    }
    catch(err){
      return {
        statusCode:200,
        data:err,
        status:"success",
        message:"test"
      }
    }

  }
}
