import { IsString, IsNumber, IsEnum, IsNotEmpty,IsOptional } from 'class-validator';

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
 
  restaurant_id:any;

  @IsEnum(['recommended', 'activated'])
  type: string;

  @IsEnum(['percentage', 'rate'])
  discount_type: string;

  expiresAt: Date;
}
