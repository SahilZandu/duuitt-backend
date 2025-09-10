import { PartialType } from '@nestjs/mapped-types';
import { CreateCartDto } from './create-cart.dto';
import { IsNotEmpty, IsOptional } from 'class-validator';

export class UpdateCartDto extends PartialType(CreateCartDto) {
  @IsNotEmpty()
  cart_id: any;

  @IsOptional()
  selected_add_on: any;

  @IsOptional()
  offer_id: any;

  @IsOptional()
  platform_fee: number;

  @IsOptional()
  delivery_fee: number;

  @IsOptional()
  delivery_fee_gst: number;

  @IsOptional()
  gst_charges: number;

  @IsOptional()
  total_pay: number;
}
