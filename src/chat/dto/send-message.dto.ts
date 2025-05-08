import { IsNotEmpty, IsString, IsIn } from 'class-validator';

export class SendMessageDto {
  @IsString()
  @IsNotEmpty()
  orderId: string;

  @IsString()
  @IsNotEmpty()
  riderId: string;

  @IsString()
  @IsNotEmpty()
  customerId: string;

  @IsString()
  @IsNotEmpty()
  message: string;

  @IsString()
  @IsIn(['customer', 'rider'])
  senderRole: 'customer' | 'rider';
}
