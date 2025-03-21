import { IsEnum, IsNumber, IsString } from 'class-validator';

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
}
