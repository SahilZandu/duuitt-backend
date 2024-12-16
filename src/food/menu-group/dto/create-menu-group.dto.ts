import {
  
    IsNotEmpty,IsOptional
  } from 'class-validator';
  
export class CreateMenuGroupDto {

  @IsOptional()
  vendor_id:any

    @IsNotEmpty({ message: 'Restaurant id is required' })
    restaurant_id:any

    @IsNotEmpty({message:"Menu name is required"})
    name:string

    @IsNotEmpty({message:"Menu position is required"})
    position:number

    @IsNotEmpty({message:"Status is required"})
    status:boolean
}
