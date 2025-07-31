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

class BankDto {
  @IsNotEmpty()
  bank_name: string;

  @IsNotEmpty()
  @Validate(GlobalValidation, ['IsAccount'], {
    message: 'Invalid account number format',
  })
  account_number: string;

  @IsNotEmpty()
  @Validate(GlobalValidation, ['IsIFSC'], { message: 'Invalid IFSC format' })
  ifsc_code: string;

  @IsEnum(['approved', 'pending', 'declined'])
  status: { type: String; default: null };

  @IsOptional()
  reason?: string; // ✅ Added reason field
}
export class BankDetailDto {
  @IsNotEmpty()
  @ValidateNested()
  @Type(() => BankDto)
  bank_detail: BankDto;
}
