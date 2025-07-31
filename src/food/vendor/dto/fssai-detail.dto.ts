import {
  IsNotEmpty,
  IsBoolean,
  IsEnum,
  ValidateNested,
  Validate,
  IsOptional,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { GlobalValidation } from 'src/common/validations/validations';

class FssaiDto {
  @IsNotEmpty()
  account_number: string;

  @IsNotEmpty()
  expiration_date: string;

  @IsNotEmpty()
  image: string;

  @IsEnum(['approved', 'pending', 'declined'])
  status: { type: String; default: null };

  @IsOptional()
  reason?: string; // ✅ Added reason field
}

export class FssaiDetailDto {
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => FssaiDto)
  fssai_detail: FssaiDto;
}
