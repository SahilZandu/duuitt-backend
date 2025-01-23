import { PartialType } from '@nestjs/mapped-types';
import { CreateManuGroupDto } from './craete-menu-group.dto';
import {IsNotEmpty} from 'class-validator';
export class UpdateManuGroupDtoDto extends PartialType(CreateManuGroupDto) {

@IsNotEmpty()
category_id:any    

}
