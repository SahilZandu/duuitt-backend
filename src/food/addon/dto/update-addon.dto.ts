import { PartialType } from '@nestjs/mapped-types';
import { CreateAddonDto } from './create-addon.dto';
import { IsOptional,IsBoolean, IsNotEmpty, IsArray } from 'class-validator';
export class UpdateAddonDto extends PartialType(CreateAddonDto) {

@IsNotEmpty()
addon_id:any

}
