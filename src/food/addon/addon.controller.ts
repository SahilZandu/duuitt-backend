import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { AddonService } from './addon.service';
import { CreateAddonDto } from './dto/create-addon.dto';
import { UpdateAddonDto } from './dto/update-addon.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('addon')
export class AddonController {
  constructor(private readonly addonService: AddonService) {}

  @Post()
  create(@Body() createAddonDto: CreateAddonDto) {
     try{

     }
     catch(err){
       return _500_error
     }
    // return this.addonService.create(createAddonDto);
  }

  @Get()
  findAll() {
    try{

    }
    catch(err){
      return _500_error
    }
    //return this.addonService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    try{

    }
    catch(err){
      return _500_error
    }
    //return this.addonService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateAddonDto: UpdateAddonDto) {
    try{

    }
    catch(err){
      return _500_error
    }
    //return this.addonService.update(+id, updateAddonDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    try{

    }
    catch(err){
      return _500_error
    }
    //return this.addonService.remove(+id);
  }
}
