import { PartialType } from '@nestjs/mapped-types';
import { CreateParcelOrderDto } from './create-parcel_order.dto';

export class UpdateParcelOrderDto extends PartialType(CreateParcelOrderDto) {}
