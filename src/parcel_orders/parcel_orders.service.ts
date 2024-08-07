import { Injectable } from '@nestjs/common';
import { CreateParcelOrderDto } from './dto/create-parcel_order.dto';
import { UpdateParcelOrderDto } from './dto/update-parcel_order.dto';

@Injectable()
export class ParcelOrdersService {
  create(createParcelOrderDto: CreateParcelOrderDto) {
    return 'This action adds a new parcelOrder';
  }

  findAll() {
    return `This action returns all parcelOrders`;
  }

  findOne(id: number) {
    return `This action returns a #${id} parcelOrder`;
  }

  update(id: number, updateParcelOrderDto: UpdateParcelOrderDto) {
    return `This action updates a #${id} parcelOrder`;
  }

  remove(id: number) {
    return `This action removes a #${id} parcelOrder`;
  }
}
