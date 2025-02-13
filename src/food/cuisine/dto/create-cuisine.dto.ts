
import {IsNotEmpty,IsOptional} from 'class-validator';
  
export class CreateCuisineDto {


    @IsNotEmpty()
    name:string
}
