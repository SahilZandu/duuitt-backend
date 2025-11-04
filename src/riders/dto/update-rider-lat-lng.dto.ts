import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
} from 'class-validator';
import { Transform } from 'class-transformer';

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
}

