import {IsNotEmpty} from 'class-validator';
export class CreateManuGroupDto {
      @IsNotEmpty({ message: 'Restaurant id is required' })
      restaurant_id:any
  
      @IsNotEmpty({message:"Category name is required"})
      name:string
  
      @IsNotEmpty({message:"Status is required"})
      status:boolean
}
