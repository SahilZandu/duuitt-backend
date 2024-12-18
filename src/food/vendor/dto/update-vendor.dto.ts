import { PartialType } from '@nestjs/mapped-types';
import { CreateVendorDto } from './create-vendor.dto';
import {IsNotEmpty,} from 'class-validator';
export class UpdateVendorDto extends PartialType(CreateVendorDto) {

}
