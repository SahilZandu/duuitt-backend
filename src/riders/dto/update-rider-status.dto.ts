// dto/update-rider-status.dto.ts

import {
  IsBoolean,
  IsOptional,
  IsString,
  IsDateString,
  IsMongoId,
} from 'class-validator';

export class UpdateRiderStatusDto {
  @IsMongoId()
  rider_id: string;

  @IsOptional()
  @IsBoolean()
  is_blocked?: boolean;

  @IsOptional()
  @IsString()
  blocked_reason?: string;

  @IsOptional()
  @IsBoolean()
  is_suspended?: boolean;

  @IsOptional()
  @IsDateString()
  suspended_until?: string;

  @IsOptional()
  @IsString()
  suspended_reason?: string;
}
