// src/distance-rate/dto/create-distance-rate.dto.ts

import { IsNumber, Min } from 'class-validator';

export class CreateDistanceRateDto {
  @IsNumber()
  @Min(0)
  max_distance: number;

  @IsNumber()
  @Min(0)
  rate_per_km: number;
}
