import { PartialType } from '@nestjs/mapped-types';
import { CreateParcelOrderDto } from './create-parcel-order.dto';

export class UpdateParcelOrderDto extends PartialType(CreateParcelOrderDto) {
    

}
