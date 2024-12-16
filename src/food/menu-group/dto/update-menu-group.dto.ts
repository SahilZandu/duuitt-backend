import { PartialType } from '@nestjs/mapped-types';

import { CreateMenuGroupDto } from './create-menu-group.dto';
import {IsNotEmpty,IsOptional, IsString} from 'class-validator';
export class UpdateMenuGroupDto {
    //@IsOptional({ message: 'Restaurant id is required' })
   //@IsNotEmpty({ message: 'Restaurant id is required' })
   @IsNotEmpty({message:"Menu id is required"})
   menu_id:any



   @IsNotEmpty({ message: 'Restaurant id is required' })
   restaurant_id:any

   @IsOptional({message:"Menu name is required"})
   name:string

   @IsOptional({message:"Menu position is required"})
   position:number

   @IsOptional({message:"Status is required"})
   status:boolean

}
