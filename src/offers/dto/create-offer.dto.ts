import { IsString, IsNumber, IsEnum, IsNotEmpty } from 'class-validator';

export class CreateOfferDto {
  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsNumber()
  discount: number;

  @IsEnum(['active', 'inactive'])
  status: string;

  @IsNotEmpty()
  @IsString()
  restaurant_id: string;

  @IsEnum(['recommended', 'activated'])
  type: string;

  expiresAt: Date;
}
