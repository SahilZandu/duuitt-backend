import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

class CoordinateDto {
  @IsOptional()
  @IsNumber({}, { message: 'Latitude must be a number' })
  @Transform(({ value }) => value !== undefined ? parseFloat(value) : undefined)
  latitude?: number;

  @IsOptional()
  @IsNumber({}, { message: 'Longitude must be a number' })
  @Transform(({ value }) => value !== undefined ? parseFloat(value) : undefined)
  longitude?: number;
}

export class UpdateRiderLatLngDto {
  @IsNotEmpty({ message: 'Rider ID is required' })
  @IsString({ message: 'Rider ID must be a string' })
  rider_id: string;

  @IsNotEmpty({ message: 'Latitude is required' })
  @IsNumber({}, { message: 'Latitude must be a number' })
  @Transform(({ value }) => parseFloat(value))
  lat: number;

  @IsNotEmpty({ message: 'Longitude is required' })
  @IsNumber({}, { message: 'Longitude must be a number' })
  @Transform(({ value }) => parseFloat(value))
  lng: number;

  @IsOptional()
  @IsString({ message: 'Rider moment must be a string' })
  rider_moment?: string;

  @IsOptional()
  @IsArray({ message: 'Root coordinates must be an array' })
  @ValidateNested({ each: true })
  @Type(() => CoordinateDto)
  root_coordinates?: CoordinateDto[] | null;

  @IsOptional()
  @IsNumber({}, { message: 'Distance in km must be a number' })
  @Transform(({ value }) => value !== null && value !== undefined ? parseFloat(value) : null)
  distancekm?: number | null;

  @IsOptional()
  @IsString({ message: 'ETA must be a string' })
  eta?: string | null;
}

