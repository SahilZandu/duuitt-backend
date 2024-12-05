import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { MenuItemsService } from './menu-items.service';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('menu-items')
export class MenuItemsController {
  constructor(private readonly menuItemsService: MenuItemsService) {}

  @Post()
  async create(@Body() createMenuItemDto: CreateMenuItemDto) {
     try{
      let data = await  this.menuItemsService.create(createMenuItemDto);       
       return {
          statusCode:200,
          data:data,
          status:"success",
          message:"Menu item created successfully"
       } 
    }
     catch(err){
      return _500_error
     }
  }

  @Get()
  findAll() {
    return this.menuItemsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.menuItemsService.findOne(+id);
  }

  @Post('update')
  update( @Body() updateMenuItemDto: any) {
    return this.menuItemsService.update(updateMenuItemDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.menuItemsService.remove(+id);
  }
}
