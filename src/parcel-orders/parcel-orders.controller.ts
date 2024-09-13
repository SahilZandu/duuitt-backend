import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  UseGuards,
} from '@nestjs/common';
import { _500_error } from 'src/common/utilities/500';
import { ParcelOrdersService } from './parcel-orders.service';
import { CreateParcelOrderDto } from './dto/create-parcel-order.dto';
import { UpdateParcelOrderDto } from './dto/update-parcel-order.dto';
import { CancelParcelOrderDto } from './dto/cancel-parcel-order.dto';
import { RatingToRiderDto } from './dto/rating-to-rider.dto';
import {ParceOrderStatusDto} from "./dto/pacel-order-status.dto"
import {Roles} from "../common/decorators/roles/roles.decorator"
import {Role} from "../common/Enums/role.enum"
import {RolesGuard} from "../common/guards/roles/roles.guard"
@Controller('parcel-orders')
export class ParcelOrdersController {
  constructor(private readonly parcelOrdersService: ParcelOrdersService) {}

  @Post()
  @Roles(Role.CUSTOMER)
  @UseGuards(RolesGuard)
  async create(
    @Body() createParcelOrderDto: CreateParcelOrderDto,
    @Req() request: Request,
  ) {
    try{
      const data = await this.parcelOrdersService.create(createParcelOrderDto,request);
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'success',
      };
    }
    catch(error){
      return _500_error;
    }

  }

  @Get()
  findAll() {
    try{
      return this.parcelOrdersService.findAll();
    }
    catch(error){
       return _500_error;
    }

  }

  @Get(':id')
 async  findOne(@Param('id') id: string) {
    try{
     
     return {
      statusCode:200,
      status:"success",
      data:await this.parcelOrdersService.findOne(+id),
      message:"success"
     } 

    }
    catch(error){
     return _500_error;
    }

  }
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateParcelOrderDto: UpdateParcelOrderDto,
  ) {
    try{
      return {
         stastusCode:200,
         message:'Order updated successfully',
         data:await this.parcelOrdersService.update(id, updateParcelOrderDto),
         status:"success" 
      }
    }
    catch(error){
      return _500_error;
    }

  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.parcelOrdersService.remove(+id);
  }
  @Post('cancel')
  async cancel(
    @Body() cancelParcelOrderDto: CancelParcelOrderDto,
    @Req() request: Request,
  ) {
    try {
      await this.parcelOrdersService.cancelOrder(cancelParcelOrderDto, request);
      return {
        statusCode: 200,
        data: [],
        status: 'success',
        code: 200,
        message: 'Order canceled successsfully',
      };
    } catch (error) {
     return _500_error;
    }
  }
  @Roles(Role.CUSTOMER)
  @UseGuards(RolesGuard)
  @Post('rate-rider')
  async RateToRider(@Body() ratingToRiderDto:RatingToRiderDto,@Req() request:any){
    try{
     let data= await this.parcelOrdersService.RateToRider(ratingToRiderDto,request.user.id);
     return {
      statusCode: 200,
      data: data,
      status: 'success',
      code: 200,
      message: 'Rating and review given successfully',
    };
    }
    catch(error){
     return _500_error;
    }
  }
  @Post('/update-order-status/')
  @Roles(Role.RIDER)
  @UseGuards(RolesGuard)
  async UpdateOrderStatus(@Body() updateParcelOrderDto:ParceOrderStatusDto,@Req() request:any){
     try{
         let data= await this.parcelOrdersService.UpdateOrderStatus(updateParcelOrderDto._id,
          request.user.id,updateParcelOrderDto.status,
          ); 
         return {
            statusCode:200,
            "status":"success",
            message:"Parcel order's status updated",
            data:data
         }
        }
     catch(error){
        return _500_error;
     }
  }
  
}
