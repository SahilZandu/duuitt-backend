import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { AddonService } from './addon.service';
import { CreateAddonDto } from './dto/create-addon.dto';
import { UpdateAddonDto } from './dto/update-addon.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('addon')
export class AddonController {
  constructor(private readonly addonService: AddonService) {}

  @Post()
  async create(@Body() createAddonDto: CreateAddonDto) {
     try{
      if(!createAddonDto.restaurant_id || !createAddonDto.food_item_id){
         return {
          statusCode:400,
          status:"success",
          data:null,
          message:"Restaurant Id and Food Item Id is required"
         }
      }
     let data= await  this.addonService.create(createAddonDto);
      return {
         statusCode:200,
         status:"success",
         data:data,
         message:"Addon Product created"
      } 
    }
     catch(err){
       return _500_error
     }

  }

  @Get()
  findAll() {
    try{
      let data=null;
      return {
        statusCode:200,
        status:"success",
        data:data,
        message:"Addon Product created"
     } 
    }
    catch(err){
      return _500_error
    }
    //return this.addonService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    try{
      let data=null;
      return {
        statusCode:200,
        status:"success",
        data:data,
        message:"Addon Product created"
     } 
    }
    catch(err){
      return _500_error
    }
    //return this.addonService.findOne(+id);
  }

  @Post('/update')
  async update(@Body() updateAddonDto: UpdateAddonDto) {
    try{
      if(!updateAddonDto.addon_id){
          return {
             statusCode:400,
             status:"success",
             data:null,
             message:"Addon Id is required"

          }
      }
      let data=await this.addonService.update(updateAddonDto);
      return {
        statusCode:200,
        status:"success",
        data:data,
        message:"Addon Product created"
     } 
    }
    catch(err){
      return _500_error
    }
    
  }
  @Delete(':id')
  remove(@Param('id') id: string) {
    try{
      let data=null;
      return {
        statusCode:200,
        status:"success",
        data:data,
        message:"Addon Product created"
     } 
    }
    catch(err){
      return _500_error
    }
    //return this.addonService.remove(+id);
  }
}
