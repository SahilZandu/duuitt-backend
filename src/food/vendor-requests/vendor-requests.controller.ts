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
import { VendorRequestService } from './vendor-requests.service';
import { CreateVendorRequestDto } from './dto/create-vendor-request.dto';
import { UpdateVendorRequestDto } from './dto/update-vendor-request.dto';
import { _500_error } from 'src/common/utilities/500';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { VendorProfileDto } from '../vendor/dto/vendor-profile.dto';
@Controller('admin/requests')
export class RequestsController {
  constructor(private readonly vendorrequestService: VendorRequestService) {}

  getDto(key) {
    switch (key) {
      case 'fssai_detail':
        return CreateVendorRequestDto;
      case 'bank_detail':
        return CreateVendorRequestDto;
      case 'gstn_detail':
        return CreateVendorRequestDto;
      case 'pan_detail':
        return CreateVendorRequestDto;
      case 'profile_update':
        return VendorProfileDto;
        return null;
    }
  }
  @Post()
  async create(
    @Body() createRequestDto: CreateVendorRequestDto,
    @Req() req: any,
  ) {
    try {
      let data = await this.vendorrequestService.create(
        createRequestDto,
        req.user_id,
      );
    } catch (err) {
      return _500_error;
    }
  }

  @Get('/all')
  async findAll(@Body() body: { vendor_id: any }, @Req() request: any) {
    try {
      let data;
      if (body.vendor_id) {
        data = await this.vendorrequestService.findAll(request.user.id);
      } else {
        data = await this.vendorrequestService.findAll(null);
      }
      return {
        statusCode: 200,
        data: data,
        status: 'success',
        message: 'Records fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/edit')
  async findOne(@Body() body: { request_id: any }) {
    try {
      let data = await this.vendorrequestService.findOne(body.request_id);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Request fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }

  @Post('/update')
  // async update(@Body() body: any) {
  //   try {
  //     let dto: any = this.getDto(body.type);
  //     if (!dto) {
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message: 'Please send correct key',
  //         status: 'success',
  //       };
  //     }
  //     const { restaurant_id, type } = body;

  //     let oWithKey: any = '';

  //     oWithKey = { type: body.type };
  //     const dtoInstance = plainToInstance(dto, body);
  //     const errors = await validate(dtoInstance);
  //     if (errors && errors.length > 0) {
  //       console.log(errors);
  //       const firstConstraintKey =
  //         errors[0] && errors[0].constraints ? errors[0].constraints : '';
  //       let key = Object.keys(firstConstraintKey)[0];
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message: firstConstraintKey[key] ? firstConstraintKey[key] : 'Error',
  //         status: 'success',
  //       };
  //     }

  //     let data = await this.vendorrequestService.update(body);
  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       data: data,
  //       message: 'Request status updated successfully',
  //     };
  //   } catch (err) {
  //     console.log(err);
  //     return _500_error;
  //   }
  // }
  async update(@Body() body: any) {
  try {
    let dto: any = this.getDto(body.type);
    if (!dto) {
      return {
        statusCode: 400,
        data: null,
        message: 'Please send correct key',
        status: 'success',
      };
    }

    // Validate that reason is provided when status is declined
    if (body.status === 'declined' && (!body.reason || body.reason.trim() === '')) {
      return {
        statusCode: 400,
        data: null,
        message: 'Reason is required when status is declined',
        status: 'error',
      };
    }

    // Validate reason length if provided
    if (body.reason && body.reason.length > 500) {
      return {
        statusCode: 400,
        data: null,
        message: 'Reason cannot exceed 500 characters',
        status: 'error',
      };
    }

    const { restaurant_id, type } = body;

    let oWithKey: any = '';

    oWithKey = { type: body.type };
    const dtoInstance = plainToInstance(dto, body);
    const errors = await validate(dtoInstance);
    if (errors && errors.length > 0) {
      console.log(errors);
      const firstConstraintKey =
        errors[0] && errors[0].constraints ? errors[0].constraints : '';
      let key = Object.keys(firstConstraintKey)[0];
      return {
        statusCode: 400,
        data: null,
        message: firstConstraintKey[key] ? firstConstraintKey[key] : 'Error',
        status: 'success',
      };
    }

    let data = await this.vendorrequestService.update(body);
    return {
      statusCode: 200,
      status: 'success',
      data: data,
      message: 'Request status updated successfully',
    };
  } catch (err) {
    console.log(err);
    return _500_error;
  }
}

  @Post('/delete')
  async remove(@Body() body: { request_id: any }) {
    try {
      let data = await this.vendorrequestService.remove(body.request_id);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Request deleted updated successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
}
