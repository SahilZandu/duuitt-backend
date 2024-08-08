import { Injectable } from '@nestjs/common';
import { CreateParcelDto } from './dto/create-parcel.dto';
import { UpdateParcelDto } from './dto/update-parcel.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Parcel } from './entities/parcel.entity';
import { CustomerService } from '../customer/customer.service';

@Injectable()
export class ParcelService {
  constructor(
    @InjectRepository(Parcel)
    private readonly parcelRepository: Repository<Parcel>,
    private readonly customerService: CustomerService,
  ) {}
  async create(createParcelDto: any, request: any) {
    console.log(createParcelDto);
    let data = await this.customerService.getLoggedInCustomerInfo(request);
    // console.log("hiiiii",data.token);

    let data2 = await this.parcelRepository.save({
      ...createParcelDto,
      customer: data._id,
    });
    return data2;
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
