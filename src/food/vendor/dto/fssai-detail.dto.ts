import {IsNotEmpty,IsBoolean,ValidateNested,Validate} from 'class-validator';
import{Transform,Type} from "class-transformer"
import { GlobalValidation } from 'src/common/validations/validations';

 class FssaiDto{
  @IsNotEmpty()

  account_number: string;

  @IsNotEmpty()
  expiration_date: string;

  @IsNotEmpty()
  image: string;

  @IsNotEmpty()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  completed: boolean;
 }

export class FssaiDetailDto  {
@IsNotEmpty()
@ValidateNested()
@Type(()=>FssaiDto)
fssai_detail:FssaiDto
}