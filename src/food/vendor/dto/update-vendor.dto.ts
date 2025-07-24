import { PartialType } from '@nestjs/mapped-types';
import { CreateVendorDto } from './create-vendor.dto';
import { IsNotEmpty, IsOptional } from 'class-validator';
export class UpdateVendorDto extends PartialType(CreateVendorDto) {
  @IsOptional()
  device_id: string;

  @IsOptional()
  fcm_token: string;

  @IsNotEmpty()
  vendor_id: string;
}
