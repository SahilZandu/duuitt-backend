import { IsNumber, IsString, IsEnum, IsNotEmpty, IsOptional } from 'class-validator';

export class UpdateWalletDto {
  @IsNotEmpty()
  @IsString()
  created_by: string;

  @IsNotEmpty()
  @IsNumber()
  amount: number;

  @IsOptional()
  currency: string;

  @IsEnum(['rider','customer','vendor'])
  user_type: 'rider' | 'customer' |'vendor';

  @IsEnum(['credit', 'debit'])
  type: 'credit' | 'debit';

  @IsEnum(['recharge', 'completeride','deposits','duuitt_credits'])
  status: 'recharge' | 'completeride' |'deposits' |'duuitt_credits';

  @IsNotEmpty()
  @IsString()
  payment_id:string;

  @IsString()
  reason: string;
}