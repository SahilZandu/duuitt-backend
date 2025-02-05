import {  IsEnum, IsNumber, Validate,IsBoolean, IsOptional,IsNotEmpty } from 'class-validator';
import { Transform } from 'class-transformer';
import {GlobalValidation} from "src/common/validations/validations"
export class CreateDishDto {

  @IsNotEmpty()
  name:any 
}
