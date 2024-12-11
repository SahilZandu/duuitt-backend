import {
    IsString,
    IsOptional,
    IsPhoneNumber,
    IsDate,
    IsEmail,
    IsNumber,
    Length,
    IsObject,
    IsNotEmpty
  } from 'class-validator';
  
export class CreateMenuGroupDto {

    @IsOptional()
    menu_group_id:any
     
    @IsNotEmpty({ message: 'Restaurant id is required' })
    restaurant_id:any

    @IsNotEmpty({message:"Menu name is required"})
    name:string

    @IsNotEmpty({message:"Menu position is required"})
    position:number

    @IsNotEmpty({message:"Status is required"})
    status:boolean
}
