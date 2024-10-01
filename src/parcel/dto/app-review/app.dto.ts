
import {IsNotEmpty,IsOptional,ValidateNested, IsString, Validate,IsEnum,IsObject, IsArray } from 'class-validator';
import { GlobalValidation } from 'src/common/validations/validations';
import { Type } from 'class-transformer';
export class AppReviewDto{
    @Validate(GlobalValidation, ['IsEmpty'], {
        message: 'User id is required',
      })
    user_id:string  
    
    @Validate(GlobalValidation, ['IsEmpty'], {
        message: 'Type of user is required',
      })
    @IsEnum(['customer','rider'],{message:"Type can be customer or rider"})
      type:string  
    
    @Validate(GlobalValidation, ['IsEmpty'], {
        message: 'Feedback is required',
      })
      feedback:string  
}