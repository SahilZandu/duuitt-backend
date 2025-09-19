import {
  IsNumber,
  IsString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
} from 'class-validator';

export class UpdateWalletDto {
  @IsNotEmpty()
  @IsString()
  created_by: string;

  @IsNotEmpty()
  @IsNumber()
  amount: number;

  @IsOptional()
  @IsNumber()
  admin_commission_amount?: number;

  @IsOptional()
  currency: string;

  @IsEnum(['rider', 'customer', 'vendor'])
  user_type: 'rider' | 'customer' | 'vendor';

  // @IsEnum(['credit', 'debit'])
  // type: 'credit' | 'debit';
  // Add by Shivendra
  @IsEnum(['credit', 'debit', 'credit-earning', 'food-order-credit'])
  type: 'credit' | 'debit' | 'credit-earning' | 'food-order-credit';

  @IsEnum(['recharge', 'completed', 'deposits', 'duuitt_credits'])
  status: 'recharge' | 'completed' | 'deposits' | 'duuitt_credits';

  @IsOptional()
  @IsString()
  payment_id: string;

  @IsString()
  reason: string;
}
