// src/contact/contact.service.ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Contact, ContactDocument } from './entities/contact.entity';
import { UpdateContactDto } from './dto/update-contact.dto';
import { SetupPlatformFreeGstDto } from './dto/setup-platform-free-gst.dto';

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

  async setupPlatformFreeGst(dto: SetupPlatformFreeGstDto) {
    const { contact_id, ...updateFields } = dto;

    if (contact_id) {
      const contact = await this.contactModel.findById(contact_id);
      if (!contact) {
        throw new Error('Contact not found with provided ID');
      }

      return this.contactModel.findByIdAndUpdate(
        contact_id,
        { $set: updateFields },
        { new: true },
      );
    } else {
      const newContact = new this.contactModel(updateFields);
      return newContact.save();
    }
  }
}
