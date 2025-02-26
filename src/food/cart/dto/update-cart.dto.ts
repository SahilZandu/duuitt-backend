import { PartialType } from '@nestjs/mapped-types';
import { CreateCartDto, SelectedAddOnDto } from './create-cart.dto';
import {
  IsNotEmpty,
  IsMongoId,
  IsOptional,
  IsArray,
  ValidateNested,
} from 'class-validator';
import mongoose from 'mongoose';
import { Transform, Type } from 'class-transformer';

export class UpdateCartDto extends PartialType(CreateCartDto) {
  @IsNotEmpty()
  @IsMongoId()
  cart_id: mongoose.Schema.Types.ObjectId;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SelectedAddOnDto)
  @Transform(({ value }) => value ?? [])
  selected_add_on?: SelectedAddOnDto[];
}
