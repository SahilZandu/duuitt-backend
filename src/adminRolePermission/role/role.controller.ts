import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { RoleService } from './role.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Controller('roles')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Post()
  create(@Body() createRoleDto: CreateRoleDto) {
    return this.roleService.create(createRoleDto);
  }

  @Get('list')
  findAll() {
    return this.roleService.findAll();
  }

  @Get('edit/:id')
  edit(@Param('id') id: string) {
    return this.roleService.edit(id);
  }

  @Post('update/:id')
  update(@Param('id') id: string, @Body() updateRoleDto: UpdateRoleDto) {
    return this.roleService.update(id, updateRoleDto);
  }

  @Get('delete/:id')
  remove(@Param('id') id: string) {
    return this.roleService.remove(id);
  }
}
