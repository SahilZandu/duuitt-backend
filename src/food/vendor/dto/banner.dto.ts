import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsDateString,
  ValidateNested,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AdditionalDetailDto {
  @IsOptional()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  details?: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsOptional()
  @IsString()
  box_type?: string;
}

export class BannerDto {
  @IsArray()
  @IsNotEmpty({ each: true })
  @IsString({ each: true })
  image_urls: string[];

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  backgroundColor?: string;

  @IsOptional()
  @IsString()
  backgroundColorText?: string;

  @IsOptional()
  @IsDateString({}, { message: 'expireAt must be a valid ISO date string' })
  expireAt?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdditionalDetailDto)
  additional_details?: AdditionalDetailDto[];

  @IsOptional()
  @IsObject()
  image_size?: {
    height?: string;
    width?: string;
  };

  @IsOptional()
  @IsString()
  status?: string;
}
