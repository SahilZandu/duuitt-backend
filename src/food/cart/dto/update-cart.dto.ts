import { PartialType } from '@nestjs/mapped-types';
import { CreateCartDto } from './create-cart.dto';
import { IsNotEmpty, IsArray, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

class AddOnItem {
  name: string;
  price: number;
  _id: string;
}

export class UpdateCartDto extends PartialType(CreateCartDto) {
  @IsNotEmpty()
  cart_id: any;

  @IsOptional()
  @IsArray()
  @Transform(({ value }) => value ?? [])
  selected_add_on?: AddOnItem[];
}
