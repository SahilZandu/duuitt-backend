import { IsNotEmpty, IsOptional, IsString, IsNumber } from 'class-validator';

export class PurchaseGiftCardDto {
  @IsNotEmpty()
  @IsString()
  customerId: string;

  @IsNotEmpty()
  @IsString()
  giftCardId: string;

  @IsNotEmpty()
  @IsNumber()
  amount: number;

  @IsOptional()
  @IsString()
  message?: string;
}
