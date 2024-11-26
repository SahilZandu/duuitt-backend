import { Controller, Get, Post, Body, Patch, Param, Delete,Req } from '@nestjs/common';
import { RestaurantService } from './restaurant.service';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('restaurant')
export class RestaurantController {
  constructor(private readonly restaurantService: RestaurantService) {}

  @Post()
  async create(@Body() createRestaurantDto: CreateRestaurantDto) {

     try{
      let data= await this.restaurantService.create(createRestaurantDto);
      return {
          statusCode:200,
          data:data,
          status:"success",
          message:"Restaurant registered successfully"
      }
     }
     catch(err){
      return _500_error
     }
  }

  @Post('update-online-status')
  updateOnline(@Req() request:any,@Body() body:any){

  }

  @Get()
  findAll() {
    return this.restaurantService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.restaurantService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateRestaurantDto: UpdateRestaurantDto) {
    return this.restaurantService.update(+id, updateRestaurantDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.restaurantService.remove(+id);
  }
}
