import { Controller, Get, Post, Body, Patch, Param, Delete ,Req} from '@nestjs/common';
import { MenuItemsService } from './menu-items.service';
import { CreateMenuItemDto } from './dto/create-menu-item.dto';
import { UpdateMenuItemDto } from './dto/update-menu-item.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('menu-items')
export class MenuItemsController {
  constructor(private readonly menuItemsService: MenuItemsService) {}

  @Post()
  async create(@Body() createMenuItemDto: CreateMenuItemDto,@Req() req:any) {
     try{
      let data = await  this.menuItemsService.create(createMenuItemDto,req.user.restaurant_id);       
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
 async  update( @Body() updateMenuItemDto: any,@Req() req:any) {
    try{
      let data= await this.menuItemsService.update(updateMenuItemDto,req.user.restaurant_id);
      return {
          statusCode:200,
          status:"success",
          data:data,
          message:"Menu item updated successfully"
      }
    }
    catch(err){
      return _500_error;
    }
    
  }

  @Post('/delete')
  async remove(@Body() body:{menu_item_id:string},@Req() req:any) {
    try{
      let data= await this.menuItemsService.remove(body.menu_item_id,req.user.restaurant_id);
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
