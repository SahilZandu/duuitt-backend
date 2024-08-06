import {
    IsString,
    IsNumber,
    IsNotEmpty
  } from 'class-validator';
  
export class CreateParcelDto {
  @IsNumber()
  @IsNotEmpty()
  weight: string;

  @IsString()
  @IsNotEmpty()
  type:string

}
