
import {IsNotEmpty,IsOptional,ValidateNested, IsString, Validate,IsEnum,IsObject, IsArray } from 'class-validator';
import { GlobalValidation } from 'src/common/validations/validations';
import { Type } from 'class-transformer';
export class AppReviewDto{

    @IsOptional()
    user_id:string  
    @IsEnum(['customer','rider'],{message:"Type can be customer or rider"})
      type:string  
    
    @Validate(GlobalValidation, ['IsEmpty'], {
        message: 'Feedback is required',
      })
      feedback:string  
}