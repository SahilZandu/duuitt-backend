import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { RidersService } from './riders.service';
import { CreateRiderDto } from './dto/create-rider.dto';
import { UpdateRiderDto } from './dto/update-rider.dto';
import { Public } from 'src/common/decorators/public.decorator';

@Controller('riders')
export class RidersController {
  constructor(private readonly ridersService: RidersService) {}

  @Public()
  @Post()
  async create(@Body() createRiderDto: CreateRiderDto) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.create(createRiderDto),
    };
  }

  @Get()
  async findAll(
    @Query('limit') limit: number = 10,
    @Query('page') page: number = 10,
    @Query('fields') fields?: string,
  ) {
    // Convert fields parameter to an array of fields
    const selectFields = fields ? fields.split(',') : undefined;

    const result = await this.ridersService.findAll(
      +limit,
      +page,
      selectFields,
    );

    return {
      statusCode: HttpStatus.OK,
      data: result,
    };
  }

  @Get('protected/rider-details')
  async riderInfo(@Req() req: Request) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.getLoggedInRiderInfo(req),
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.findOne(id),
    };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateRiderDto: UpdateRiderDto,
  ) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.update(id, updateRiderDto),
    };
  }

  @Public()
  @Post('protected/send-otp')
  async sendOtp(
    @Body('phone') phone: string = null,
    @Body('email') email: string = null,
  ) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.sendOtp(phone, email),
    };
  }

  @Public()
  @Post('protected/verify-otp')
  async verifyOtp(
    @Body('phone') phone: string = null,
    @Body('email') email: string = null,
    @Body('otp') otp: number = null,
  ) {
    return {
      statusCode: HttpStatus.OK,
      data: await this.ridersService.verifyOtp(phone, email, otp),
    };
  }

  // @Delete(':id')
  // async remove( @Param('id') id: string) {
  //   return await this.ridersService.remove( id);
  // }
}
