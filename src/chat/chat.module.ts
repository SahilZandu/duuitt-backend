import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { ChatMessageModel, ChatMessageSchema } from './schemas/chat.schema'; // Use the correct export
import { OrderModule } from 'src/order/order.module';
import { ChatGateway } from './chat.gateway'; // Add the ChatGateway here
import { FirebaseModule } from 'src/firebase/firebase-module.module';
import {
  FoodOrder,
  FoodOrderSchema,
} from 'src/food/food-order/entities/food-order.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'ChatMessage', schema: ChatMessageSchema },
      { name: FoodOrder.name, schema: FoodOrderSchema },
    ]),
    forwardRef(() => OrderModule), // Use forwardRef if there's circular dependency with OrderModule

    FirebaseModule.forRoot(
      {
        project_id: process.env.FIREBASE_RIDER_PROJECT_ID,
        client_email: process.env.FIREBASE_RIDER_CLIENT_EMAIL,
        private_key: process.env.FIREBASE_RIDER_PRIVATE_KEY,
      },
      {
        project_id: process.env.FIREBASE_CUSTOMER_PROJECT_ID,
        client_email: process.env.FIREBASE_CUSTOMER_CLIENT_EMAIL,
        private_key: process.env.FIREBASE_CUSTOMER_PRIVATE_KEY,
      },
      {
        project_id: process.env.FIREBASE_VENDOR_PROJECT_ID,
        client_email: process.env.FIREBASE_VENDOR_CLIENT_EMAIL,
        private_key: process.env.FIREBASE_VENDOR_PRIVATE_KEY,
      },
    ),
  ],
  providers: [ChatService, ChatGateway], // Add ChatGateway to providers
  controllers: [ChatController],
  exports: [ChatService], // Export ChatService if you need to access it elsewhere
})
export class ChatModule {}
