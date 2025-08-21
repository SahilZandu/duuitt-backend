// src/contact/contact.service.ts
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Contact, ContactDocument } from './entities/contact.entity';
import { UpdateContactDto } from './dto/update-contact.dto';
import { SetupSmallFoodOrderFeeDto } from './dto/setup-small-food-order-fee.dto';

@Injectable()
export class ContactService {
  constructor(
    @InjectModel(Contact.name) private contactModel: Model<ContactDocument>,
  ) {}

  async getContact(): Promise<Contact> {
    return this.contactModel.findOne(); // only 1 record allowed
  }

  async updateContact(dto: UpdateContactDto): Promise<Contact> {
    let record = await this.contactModel.findOne();
    if (!record) {
      record = new this.contactModel(dto); // create if not exists
    } else {
      Object.assign(record, dto); // update fields
    }
    return record.save();
  }

  async setupSmallFoodOrderFee(dto: SetupSmallFoodOrderFeeDto) {
    try {
      const { contact_id, small_order_fee, small_order_min_amount } = dto;

      // Update if exists, else create (upsert)
      const result = await this.contactModel.findOneAndUpdate(
        { _id: contact_id },
        {
          $set: {
            small_order_fee,
            small_order_min_amount,
          },
        },
        { new: true, upsert: true }, // return updated doc, create if not found
      );

      return result;
    } catch (error) {
      throw new BadRequestException(
        error.message || 'Failed to setup small order fee',
      );
    }
  }
}
