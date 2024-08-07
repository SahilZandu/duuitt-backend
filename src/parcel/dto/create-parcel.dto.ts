import {
    IsString,
    IsNumber,
    IsNotEmpty,
    IsMongoId
  } from 'class-validator';
  
export class CreateParcelDto {
  @IsNumber()
  @IsNotEmpty()
  weight: number;

  @IsString()
  @IsNotEmpty()
  type:string

  @IsMongoId()
  @IsNotEmpty()
  customer_id: string;


}
