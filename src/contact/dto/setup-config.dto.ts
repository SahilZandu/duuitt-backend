// setup-config.dto.ts

import {
  IsNumber,
  Min,
  IsNotEmpty,
  IsOptional,
  IsMongoId,
} from 'class-validator';

export class SetupConfigDto {
  @IsOptional()
  @IsMongoId()
  contact_id?: string;

  @IsNumber({}, { message: 'Max free rides must be a number' })
  @Min(0, { message: 'Max free rides cannot be negative' })
  @IsNotEmpty({ message: 'Max free rides is required' })
  max_free_rides: number;

  @IsNumber({}, { message: 'Min balance required must be a number' })
  @Min(0, { message: 'Min balance required cannot be negative' })
  @IsNotEmpty({ message: 'Min balance required is required' })
  min_balance_required: number;

  @IsNumber({}, { message: 'Max delivery distance must be a number' })
  @Min(0, { message: 'Max delivery distance cannot be negative' })
  @IsNotEmpty({ message: 'Max delivery distance is required' })
  max_delivery_distance_km: number;
}

