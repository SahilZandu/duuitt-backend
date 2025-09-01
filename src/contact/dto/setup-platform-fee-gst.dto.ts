import {
  IsMongoId,
  IsOptional,
  IsString,
  IsNumber,
  ValidateNested,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

class PlatformFeeDto {
  @IsString()
  type: string;

  @IsNumber()
  fee: number;

  @IsNumber()
  gst: number;
}

export class SetupPlatformFreeGstDto {
  @IsOptional()
  @IsMongoId({ message: 'Invalid contact_id format' })
  contact_id?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlatformFeeDto)
  platform_fees: PlatformFeeDto[];
}
