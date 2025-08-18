// src/contact/dto/setup-platform-free-gst.dto.ts
import {
  IsOptional,
  IsMongoId,
  IsNumber,
  ValidateNested,
  ArrayMinSize,
  IsString,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';

class PlatformFeeDto {
  @IsString()
  @IsIn(['rider_parcel', 'food']) // restrict allowed types
  type: string;

  @Type(() => Number)
  @IsNumber()
  fee: number;
  @Type(() => Number)
  @IsNumber()
  gst: number;
}

export class SetupPlatformFreeGstDto {
  @IsOptional()
  @IsMongoId()
  contact_id?: string;

  @ValidateNested({ each: true })
  @Type(() => PlatformFeeDto)
  @ArrayMinSize(1)
  platform_fees: PlatformFeeDto[];
}
