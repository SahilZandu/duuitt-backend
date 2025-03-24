import { IsArray, IsEnum, IsMongoId, IsNumber, IsString } from 'class-validator';
import mongoose from 'mongoose';

export enum TopUpType {
  DAY = 'day',
  WEEK = 'week',
  MONTH = 'month',
}

export class CreateTopUpDto {
  @IsString()
  title: string;

  @IsEnum(TopUpType)
  type: TopUpType;

  @IsNumber()
  price: number;

  @IsNumber()
  totalRides: number;

  @IsNumber()
  validityDays: number;

  @IsArray()
  @IsMongoId({ each: true })
  usedBy: mongoose.Types.ObjectId[];
}
