// src/contact/dto/setup-platform-free-gst.dto.ts
import { IsOptional, IsMongoId, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class SetupPlatformFreeGstDto {
  @IsOptional()
  @IsMongoId()
  contact_id?: string;

  @Type(() => Number)
  @IsNumber()
  gst_percentage: number;

  @Type(() => Number)
  @IsNumber()
  platform_free: number;
}
