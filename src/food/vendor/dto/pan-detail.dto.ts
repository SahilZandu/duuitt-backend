import {
  IsBoolean,
  IsNotEmpty,
  IsEnum,
  ValidateNested,
  Validate,
  IsOptional,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { GlobalValidation } from 'src/common/validations/validations';
class PanDto {
  @IsNotEmpty()
  @Validate(GlobalValidation, ['IsPAN'], { message: 'Invalid PAN format' })
  pan_number: string;

  @IsNotEmpty()
  image: string;

  @IsEnum(['approved', 'pending', 'declined'])
  status: { type: String; default: null };

  @IsOptional()
  reason?: string; // ✅ Added reason field
}
export class PanDetailDto {
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => PanDto)
  pan_detail: PanDto;
}
