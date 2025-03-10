import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { _500_error } from 'src/common/utilities/500';
import { Public } from 'src/common/decorators/public.decorator';
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Public()
  @Post()
  async create(@Body() createAdminDto: CreateAdminDto, @Req() req: any) {
    try {
      let data = await this.adminService.create(createAdminDto, req);
      if (data == 'ALREADY_EXIST') {
        return {
          statusCode: 400,
          status: 'success',
          message: 'Record already exists',
          data: null,
        };
      }
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Admin Registered successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }

  @Public()
  @Post('/login')
  async login(
    @Body() body: { email: string; password: string },
    @Req() req: any,
  ) {
    try {
      let data = await this.adminService.login(body.email, body.password, req);
      if (data == 'NOT_FOUND') {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Record not found',
        };
      }
      if (data == 'PASSWORD_NOT_FOUND') {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Password mismatched',
        };
      }
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Admin login successfully',
      };
    } catch (err) {
      console.log(err);
      return _500_error;
    }
  }
  @Get()
  findAll() {
    return this.adminService.findAll();
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateAdminDto: UpdateAdminDto) {
    return this.adminService.update(+id, updateAdminDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.adminService.remove(+id);
  }

  @Get('info')
  async info() {
    try {
      let data = await this.adminService.info();
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Information reterieved successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
}
