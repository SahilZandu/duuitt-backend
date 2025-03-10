import {
  IsString,
  IsNumber,
  IsEnum,
  IsOptional,
  IsNotEmpty,
} from 'class-validator';

export class UpdateOfferDto {
  @IsNotEmpty()
  offer_id: any;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  discount?: number;

  @IsOptional()
  status?: boolean;

  @IsOptional()
  restaurant_id?: string;

  @IsOptional()
  recomended: boolean;
}
