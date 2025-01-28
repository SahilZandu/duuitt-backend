import { Controller, Get, Post, Body, Patch, Param, Delete ,Req} from '@nestjs/common';
import { DishItemsService } from './dish-items.service';
import { CreateDishItemDto } from './dto/create-dish-item.dto';
import { UpdateDishItemDto } from './dto/update-dish-item.dto';
import { _500_error,getObjectId } from 'src/common/utilities/500';
import mongoose from 'mongoose';

@Controller('dish-item')
export class DishItemsController {
  constructor(private readonly menuItemsService: DishItemsService) {}

  @Post()
  async create(@Body() createMenuItemDto: CreateDishItemDto,@Req() req:any) {
     try{
      createMenuItemDto.restaurant_id=getObjectId(createMenuItemDto.restaurant_id)
      createMenuItemDto.dish_category_id=getObjectId(createMenuItemDto.dish_category_id)
      let data = await  this.menuItemsService.create(createMenuItemDto);       
       return {
          statusCode:200,
          data:data,
          status:"success",
          message:"Dish item created successfully"
       } 
    }
     catch(err){
      return _500_error
     }
  }

  @Post('/all')
 async  findAll(@Body() body:{restaurant_id:any}, @Req() req:any) {
    try{
      if(!body.restaurant_id){
          return {
             statusCode:400,
             status:"suceess",
             data:null,
             message:"Restaurant id is required"
          }
      }
     let data =await this.menuItemsService.findAll(body.restaurant_id);      
      return {
          statusCode:200,
          data:data,
          status:"success",
          Message:"Dish Items fetched succssfully"
      }
    }
    catch(err){
     return _500_error
    }

  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.menuItemsService.findOne(+id);
  }

  @Post('update')
 async  update( @Body() updateDishItemDto: UpdateDishItemDto,@Req() req:any) {
    try{
      if(!updateDishItemDto.restaurant_id || !updateDishItemDto.dish_item_id){
        return {
          statusCode:400,
          status:"success",
          data:null,
          message:"Restaurant Id/ Dish Id is required"
      }

      }
      let data= await this.menuItemsService.update(updateDishItemDto);
      return {
          statusCode:200,
          status:"success",
          data:data,
          message:"Product updated successfully"
      }
    }
    catch(err){
      return _500_error;
    }
    
  }

  @Post('/delete')
  async remove(@Body() body:{dish_item_id:string},@Req() req:any) {
    try{
      let data= await this.menuItemsService.remove(body.dish_item_id,req.user.restaurant_id);
      return {
          statusCode:200,
          status:"success",
          data:data,
          messsage:"Menu item deleted successfully"
      }
    }
    catch(err){
     return _500_error
    }
    
  }


}
