import { Controller, Post, Body, Get, Param, Delete } from '@nestjs/common';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { PermissionService } from './permission.service';
import { UpdatePermissionDto } from './dto/update-permission.dto';

@Controller('permissions')
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @Post('create')
  create(@Body() createPermissionDto: CreatePermissionDto) {
    return this.permissionService.create(createPermissionDto);
  }

  @Get('list')
  findAll() {
    return this.permissionService.findAll();
  }

  @Get('edit/:id')
  edit(@Param('id') id: string){
    return this.permissionService.edit(id);
  }


  @Post('update/:id')
  update(@Param('id') id: string, @Body() updatePermissionDto: UpdatePermissionDto)
  {
    return this.permissionService.update(id, updatePermissionDto);
  }

  @Delete('delete/:id')
  delete(@Param('id') id: string){
    return this.permissionService.delete(id);
  } 
}
