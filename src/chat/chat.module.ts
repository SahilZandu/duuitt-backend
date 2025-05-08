import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { ChatMessageModel, ChatMessageSchema } from './schemas/chat.schema'; // Use the correct export
import { OrderModule } from 'src/order/order.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'ChatMessage', schema: ChatMessageSchema },
    ]),
    OrderModule,
  ],
  providers: [ChatService],
  controllers: [ChatController],
})
export class ChatModule {}
