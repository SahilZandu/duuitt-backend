import { Controller, Post, Body, Param, Get } from '@nestjs/common';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('send-message')
  async sendMessage(
    @Body('orderId') orderId: string,
    @Body('senderRole') senderRole: string,
    @Body('message') message: string,
    @Body('riderId') riderId: string,
    @Body('customerId') customerId: string,
  ) {
    // console.log('Sending message:', {
    //   orderId,
    //   senderRole,
    //   message,
    //   riderId,
    //   customerId,
    // });

    const response = await this.chatService.sendMessage(
      orderId,
      senderRole,
      message,
      riderId,
      customerId,
    );
    return response;
  }

  // Mark all messages as seen - All params in body
  @Post('mark-seen')
  async markMessagesAsSeen(
    @Body('orderId') orderId: string,
    @Body('senderRole') senderRole: string,
  ) {
    console.log('Marking messages as seen:', { orderId, senderRole });

    const response = await this.chatService.markAllAsSeen(orderId, senderRole);
    return response;
  }

  /// Check how many unseen messages - all params in body
  @Post('unseen-messages')
  async checkUnseenMessages(
    @Body('orderId') orderId: string,
    @Body('senderRole') senderRole: string,
  ) {
    //   console.log('Checking unseen messages:', { orderId, senderRole });

    const response = await this.chatService.checkUnseenMessages(
      orderId,
      senderRole,
    );
    return response;
  }

  ///    Get Chat Messages -  all in orderid
  @Get(':orderId')
  async getMessages(@Param('orderId') orderId: string) {
    try {
      // console.log('Fetching messages for order ID:', orderId); // Logging the request
      const response = await this.chatService.getMessagesByOrder(orderId);
      //  console.log('Messages fetched successfully:', response);
      return response;
    } catch (error) {
      console.error('Error fetching messages:', error); // Error logging
      return {
        statusCode: 500,
        status: 'error',
        message: 'Failed to fetch messages!',
        data: null,
      };
    }
  }
}
