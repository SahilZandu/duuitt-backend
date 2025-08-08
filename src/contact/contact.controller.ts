// src/contact/contact.controller.ts
import { Controller, Get, Put, Body, Post, HttpStatus } from '@nestjs/common';
import { ContactService } from './contact.service';
import { UpdateContactDto } from './dto/update-contact.dto';
import { Public } from 'src/common/decorators/public.decorator';

@Controller('contact')
export class ContactController {
  constructor(private readonly service: ContactService) {}

  @Public()
  @Get()
  async getContact() {
    try {
      const data = await this.service.getContact();

      return {
        statusCode: HttpStatus.OK,
        data,
        message: 'Support contact info fetched successfully',
        status: 'success',
      };
    } catch (error) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        data: null,
        message: error?.message || 'Something went wrong',
        status: 'error',
      };
    }
  }

  @Post()
  async updateContact(@Body() dto: UpdateContactDto) {
    try {
      const data = await this.service.updateContact(dto);
      return {
        statusCode: HttpStatus.OK,
        data,
        message: 'Support contact info updated successfully',
        status: 'success',
      };
    } catch (err) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        data: null,
        message: err.message || 'Update failed',
        status: 'error',
      };
    }
  }
}
