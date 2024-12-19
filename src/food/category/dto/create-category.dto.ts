import {
    IsNotEmpty,IsOptional
  } from 'class-validator';
  import { Transform } from 'class-transformer';
export class CreateCategoryDto {



  
      @IsNotEmpty({ message: 'Restaurant id is required' })
      restaurant_id:any
  
      @IsNotEmpty({message:"Category name is required"})
      name:string
  
      @IsNotEmpty({message:"Status is required"})
      @Transform(({ value }) => value === 'true')
      status:boolean
}
