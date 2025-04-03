import { IsNotEmpty, IsNumber, IsString, IsBoolean, IsOptional } from 'class-validator';

export class CreateOrderDto {
  @IsNotEmpty()
  @IsNumber()
  amount: number;

  @IsNotEmpty()
  @IsString()
  currency: string;

  @IsBoolean()
  status: boolean;

//   @IsOptional()
//   @IsString()
//   payment_id?: string; // Optional payment ID
}
