import { Injectable } from '@nestjs/common';
import { CreateVendorRequestDto } from './dto/create-vendor-request.dto';
import { UpdateVendorRequestDto } from './dto/update-vendor-request.dto';

@Injectable()
export class RequestsService {
  create(createRequestDto: CreateVendorRequestDto) {

  }

  findAll() {

  }

  findOne(id: number) {

  }

  update(id: number, updateRequestDto: UpdateVendorRequestDto) {

  }

  remove(id: number) {

  }
}
