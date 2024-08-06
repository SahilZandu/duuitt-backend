import { Injectable } from '@nestjs/common';
import { CreateParcelDto } from './dto/create-parcel.dto';
import { UpdateParcelDto } from './dto/update-parcel.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Parcel } from './entities/parcel.entity';
import { Customer } from '../customer/entities/customer.entity';
@Injectable()
export class ParcelService {
  constructor(
    @InjectRepository(Parcel)
    @InjectRepository(Customer)
  private readonly parcelRepository: Repository<Parcel>,
  private readonly customerRepository: Repository<Customer>,
 ){}
  create(createParcelDto,request) {
    
   this.parcelRepository.create(createParcelDto)
    return 'This action adds a new parcel';
  }

  findAll() {
    return `This action returns all parcel`;
  }

  findOne(id: number) {
    return `This action returns a #${id} parcel`;
  }

  update(id: number, updateParcelDto: UpdateParcelDto) {
    return `This action updates a #${id} parcel`;
  }

  remove(id: number) {
    return `This action removes a #${id} parcel`;
  }
}
