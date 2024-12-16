import { PartialType } from '@nestjs/mapped-types';
import { CreateVendorRequestDto } from './create-vendor-request.dto';

export class UpdateVendorRequestDto extends PartialType(CreateVendorRequestDto) {}
