import { IsNotEmpty, IsNumber, IsString, IsBoolean } from 'class-validator';

export class CreatePaymentDto {
  @IsNotEmpty()
  @IsNumber()
  amount: number;

  @IsNotEmpty()
  @IsString()
  currency: string;

  @IsBoolean()
  status: boolean;
}
