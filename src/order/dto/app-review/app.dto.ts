import {
  IsNotEmpty,
  IsOptional,
  ValidateNested,
  IsString,
  Validate,
  IsEnum,
  IsObject,
  IsArray,
  IsNumber,
  Min,
  Max,
} from 'class-validator';
import { GlobalValidation } from 'src/common/validations/validations';
import { Type } from 'class-transformer';
export class AppReviewDto {
  @IsOptional()
  user_id: string;
  // @IsEnum(['customer', 'rider'], { message: 'Type can be customer or rider' })
  // type: string;
  @IsEnum(['customer', 'rider', 'vendor'], {
    message: 'Type can be customer, rider, or vendor',
  })
  type: 'customer' | 'rider' | 'vendor';

  @Validate(GlobalValidation, ['IsEmpty'], {
    message: 'Feedback is required',
  })
  feedback: string;

  @IsOptional()
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: 'Rating must be a number' },
  )
  @Min(1, { message: 'Rating must be at least 1' })
  @Max(5, { message: 'Rating must be at most 5' })
  rating?: number | null;
}
