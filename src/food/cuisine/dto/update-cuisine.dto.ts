import { PartialType } from '@nestjs/mapped-types';
import { CreateCuisineDto } from './create-cuisine.dto';
import {IsNotEmpty} from 'class-validator';
export class UpdateCuisineDto extends PartialType(CreateCuisineDto) {

  @IsNotEmpty()
  cuisine_id:any
}
