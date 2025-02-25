import { PartialType } from '@nestjs/mapped-types';
import { CreateCartDto } from './create-cart.dto';
import { IsNotEmpty, IsMongoId } from 'class-validator';
import mongoose from 'mongoose';

export class UpdateCartDto extends PartialType(CreateCartDto) {
  @IsNotEmpty()
  @IsMongoId()
  cart_id: mongoose.Schema.Types.ObjectId;
}
