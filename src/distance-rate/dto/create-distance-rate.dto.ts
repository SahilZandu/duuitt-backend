import { Type } from 'class-transformer';
import {
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
  IsString,
  IsIn,
} from 'class-validator';

class SlabDto {
  @IsNumber()
  @Min(0)
  min_distance: number;

  @IsNumber()
  @Min(0)
  max_distance: number;

  @IsNumber()
  @Min(0)
  rate_per_km: number;
}

export class CreateDistanceRateDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SlabDto)
  slabs: SlabDto[];

  @IsNumber()
  base_fare: number;

  @IsNumber()
  time_fare_per_min: number;

  // @IsNumber()
  // platform_fee: number;

  @IsNumber()
  wait_time_per_min: number;

  @IsNumber()
  wait_time_max: number;

  @IsNumber()
  cancellation_min: number;

  @IsNumber()
  cancellation_max: number;

  @IsString()
  night_start: string; // HH:mm

  @IsString()
  night_end: string; // HH:mm

  @IsNumber()
  night_increase_percent: number;

  // @IsNumber()
  // surge_percent: number;

  @IsString()
  @IsIn(['ride', 'parcel', 'food'])
  distance_rate_type: string; // ride | parcel | food

  @IsNumber()
  gst_percentage: number;

  @IsNumber()
  admin_commission_percent: number;
}
