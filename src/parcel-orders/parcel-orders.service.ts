import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { ParcelOrder } from './entities/parcel-order.entity';
import { ObjectId } from 'mongodb';
@Injectable()
export class ParcelOrdersService {
  constructor(
    @InjectRepository(ParcelOrder)
    private readonly parcelOrderRepositiory: Repository<ParcelOrder>,
  ) {}
  async create(createParcelOrderDto:any, request) {
    try {
      let obj = { ...createParcelOrderDto, customer_id: request.user.id,status:"pending" };
      let data = await this.parcelOrderRepositiory.save(obj);
      return data;
    } catch (error) {
      console.log(error);
    }
  }
  findAll() {
    return `This action returns all parcelOrders`;
  }
  findOne(id: number) {
    return `This action returns a #${id} parcelOrder`;
  }

  async update(id: string, updateParcelOrderDto: any) {
    const parcel = await this.parcelOrderRepositiory.preload({
      _id: new ObjectId(id),
      ...updateParcelOrderDto,
    });
    await this.parcelOrderRepositiory.save(parcel);
    return parcel;
  }
  remove(id: number) {
    return `This action removes a #${id} parcelOrder`;
  }
  async cancelOrder(cancelParcelOrderDto: any, request) {
    return await this.parcelOrderRepositiory.update(
      {
        _id: new ObjectId(cancelParcelOrderDto.parcel_id),
        customer_id: new ObjectId(request.user.id),
      },
      { ...cancelParcelOrderDto },
    );
  }
  async orderDetail(id) {
    try {
      let data = await this.parcelOrderRepositiory.findOneBy(
         { _id: new ObjectId(id) },
        // relations:['parcels']
      );
       console.log("order detail", data);
      return data;
    } catch (error) {}
  }
}
