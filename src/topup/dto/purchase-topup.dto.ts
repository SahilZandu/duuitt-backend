import { IsEnum, IsMongoId, IsOptional, IsString } from 'class-validator';
import { TopUpType } from './create-topup.dto';

export class PurchaseTopUpDto {
  @IsMongoId()
  riderId: string;

  @IsMongoId()
  topUpId: string;

  @IsOptional()
  @IsString()
  razorpay_payment_id: string;
}
