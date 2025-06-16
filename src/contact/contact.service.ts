// src/contact/contact.service.ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Contact, ContactDocument } from './entities/contact.entity';
import { UpdateContactDto } from './dto/update-contact.dto';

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
}
