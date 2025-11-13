// src/contact/contact.service.ts
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Contact, ContactDocument } from './entities/contact.entity';
import { UpdateContactDto } from './dto/update-contact.dto';
import { SetupSmallFoodOrderFeeDto } from './dto/setup-small-food-order-fee.dto';
import { SetupPlatformFreeGstDto } from './dto/setup-platform-fee-gst.dto';
import { SetupConfigDto } from './dto/setup-config.dto';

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
    const { contact_id, platform_fees } = dto;

    if (!contact_id) {
      const newContact = new this.contactModel(dto);
      return newContact.save();
    }

    const contact = await this.contactModel.findById(contact_id);
    if (!contact) {
      throw new Error('Contact not found with provided ID');
    }

    // Loop through each platform_fee and update fee + gst
    for (const fee of platform_fees) {
      const result = await this.contactModel.updateOne(
        { _id: contact_id, 'platform_fees.type': fee.type },
        {
          $set: {
            'platform_fees.$.fee': fee.fee,
            'platform_fees.$.gst': fee.gst, // 👈 update gst too
          },
        },
      );

      // If platform fee type does not exist yet → push it
      if (result.modifiedCount === 0) {
        await this.contactModel.updateOne(
          { _id: contact_id },
          {
            $push: {
              platform_fees: {
                type: fee.type,
                fee: fee.fee,
                gst: fee.gst,
              },
            },
          },
        );
      }
    }

    return this.contactModel.findById(contact_id);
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

  async setupConfig(dto: SetupConfigDto) {
    try {
      const {
        contact_id,
        max_free_rides,
        min_balance_required,
        max_delivery_distance_km,
      } = dto;

      // Update if exists, else create (upsert)
      const result = await this.contactModel.findOneAndUpdate(
        { _id: contact_id },
        {
          $set: {
            max_free_rides,
            min_balance_required,
            max_delivery_distance_km,
          },
        },
        { new: true, upsert: true }, // return updated doc, create if not found
      );

      return result;
    } catch (error) {
      throw new BadRequestException(
        error.message || 'Failed to setup configuration',
      );
    }
  }
}
