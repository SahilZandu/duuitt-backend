import { Controller, Get, Post, Body, Patch, Param, Delete,Req } from '@nestjs/common';
import { RestaurantService } from './restaurant.service';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('restaurant')
export class RestaurantController {
  constructor(private readonly restaurantService: RestaurantService) {}

  @Post()
  async create(@Body() createRestaurantDto: CreateRestaurantDto,@Req() req:any) {

     try{
      let data= await this.restaurantService.create(createRestaurantDto,req.user.id);
       if(data=='ALREADY_EXIST'){
        return {
          statusCode:400,
          data:data,
          status:"success",
          message:"Name/phone/email already exists"
      }        
       }
      return {
          statusCode:200,
          data:data,
          status:"success",
          message:"Restaurant registered successfully"
      }
     }
     catch(err){
      console.log(err);
      return _500_error
     }
  }

  @Post('update-online-status')
 async  updateOnline(@Req() request:any,@Body() body:any){
 
  if(!body.restaurant_id){
      return {
        statusCode:400,
        message:"Restaurant id is required",
        data:null,
        status:"success"
     }
    }
    if(typeof body.is_online=='boolean'){
       try{
         let data = await this.restaurantService.updateRestaurantOnlineStatus(request.user.id,body)
         return {
          statusCode:200,
          "status":"success",
          data:data,
          message:"Restarant online status updated"
         }
        }
       catch(err){
        return _500_error
       }
    }
    else{
       return {
          statusCode:400,
          message:"Restaurant online status is required",
          data:null,
          status:"success"
       }
    }

  }
  
  @Get('/all')
  async findAll() {
    try{
     let data=await this.restaurantService.findAll();
      return {
         statusCode:200,
         status:"success",
         data:data,
         message:"Restaurants fetched successfully"
      }
    }
    catch(err){
     return _500_error
    }

  }

  @Post('/get')
  async findOne(@Body() body:{restaurant_id:any}) {
    try{
      let data=await this.restaurantService.findOne(body.restaurant_id);
      return {
         statusCode:200,
         status:"success",
         data:data,
         message:"Record fetched successfully"
      }
    }
    catch(err){
      return _500_error
    }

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
