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
  create(@Body() createRiderDto: CreateRiderDto) {
    return this.ridersService.create(createRiderDto);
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

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ridersService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateRiderDto: UpdateRiderDto) {
    return this.ridersService.update(+id, updateRiderDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.ridersService.remove(+id);
  }
}
