import { IsEnum, IsMongoId, IsString } from 'class-validator';
import { TopUpType } from './create-topup.dto';

export class PurchaseTopUpDto {
  @IsMongoId()
  riderId: string;

  @IsMongoId()
  topUpId: string;
}
