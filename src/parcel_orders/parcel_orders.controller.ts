import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { ParcelOrdersService } from './parcel_orders.service';
import { CreateParcelOrderDto } from './dto/create-parcel_order.dto';
import { UpdateParcelOrderDto } from './dto/update-parcel_order.dto';

@Controller('parcel-orders')
export class ParcelOrdersController {
  constructor(private readonly parcelOrdersService: ParcelOrdersService) {}

  @Post()
  create(@Body() createParcelOrderDto: CreateParcelOrderDto) {
    return this.parcelOrdersService.create(createParcelOrderDto);
  }

  @Get()
  findAll() {
    return this.parcelOrdersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.parcelOrdersService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateParcelOrderDto: UpdateParcelOrderDto) {
    return this.parcelOrdersService.update(+id, updateParcelOrderDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.parcelOrdersService.remove(+id);
  }
}
