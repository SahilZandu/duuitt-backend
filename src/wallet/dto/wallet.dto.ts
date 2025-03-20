import { IsNumber, IsString, IsEnum, IsNotEmpty } from 'class-validator';

export class UpdateWalletDto {
  @IsNotEmpty()
  @IsString()
  rider_id: string;

  @IsNotEmpty()
  @IsNumber()
  amount: number;

  @IsEnum(['credit', 'debit'])
  type: 'credit' | 'debit';

  @IsEnum(['recharge', 'completeride'])
  status: 'recharge' | 'completeride';

  @IsNotEmpty()
  @IsString()
  payment_id:string;

  @IsString()
  reason: string;
}