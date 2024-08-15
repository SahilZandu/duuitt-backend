import { IsEnum, Validate } from 'class-validator';
import { GlobalValidation } from '../../common/validations/validations';

export class RatingToRiderDto{

    @IsEnum([1,2,3,4,5],{message:"Rating should be in [1,2,3,4,5]"})
    rating_to_rider:number

    @Validate(GlobalValidation,["IsEmpty"],{message:"Review is required"})
    rating_review:string

}