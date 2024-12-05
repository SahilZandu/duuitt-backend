import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { MenuGroupService } from './menu-group.service';
import { CreateMenuGroupDto } from './dto/create-menu-group.dto';
import { UpdateMenuGroupDto } from './dto/update-menu-group.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('menu-group')
export class MenuGroupController {
  constructor(private readonly menuGroupService: MenuGroupService) {}

  @Post()
  async create(@Body() createMenuGroupDto: CreateMenuGroupDto) {
     try{
      let data=  await this.menuGroupService.create(createMenuGroupDto);
       return {
          statusCode:200,
          data:data,
          message:"Menu created successfully",
          status:"success"
       } 
    }
     catch(err){
       return _500_error
     }

  }

  @Get()
  findAll() {
    return this.menuGroupService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.menuGroupService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateMenuGroupDto: UpdateMenuGroupDto) {
    return this.menuGroupService.update(+id, updateMenuGroupDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.menuGroupService.remove(+id);
  }
}
