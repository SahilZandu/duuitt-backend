import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { Offer } from './schemas/offer.schema';
import { getObjectId } from 'src/common/utilities/500';

@Injectable()
export class OfferService {
  constructor(@InjectModel(Offer.name) private offerModel: Model<Offer>) {}

  async create(createOfferDto: CreateOfferDto) {
    const session = await this.offerModel.startSession();
    session.startTransaction();
    try {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      createOfferDto.restaurant_id=getObjectId(createOfferDto.restaurant_id);
      createOfferDto.expiresAt=expiresAt
      let  createdOffer = new this.offerModel({...createOfferDto});
      createdOffer=await createdOffer.save()
      await session.commitTransaction();
      session.endSession();
      return createdOffer;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw err;
    }
  }
  async findAll(restaurant_id) {
    const session = this.offerModel.startSession();
    (await session).startTransaction();
    try {
      const offers = await this.offerModel.aggregate([
        {
          $match:{
            "restaurant_id":getObjectId(restaurant_id)
          }
        }
      ]).exec();
      (await session).commitTransaction();
      (await session).endSession();     
      return offers;
    } catch (err) {
      (await session).abortTransaction();
      (await session).endSession();
      throw err;
    } finally {
      (await session).endSession();
    }
  }

  async findOne(id: string) {
    const session = this.offerModel.startSession();
    try {
      (await session).startTransaction();
      const offer = await this.offerModel.findById(id).exec();
      if (!offer) {
        throw new Error('Offer not found');
      }
      (await session).commitTransaction();
      return offer;
    } catch (err) {
      (await session).abortTransaction();
    } finally {
      (await session).endSession();
    }
  }

  async update(id: string, updateOfferDto: UpdateOfferDto) {
    const updatedOffer = await this.offerModel
      .findByIdAndUpdate(id, updateOfferDto, { new: true })
      .exec();
    if (!updatedOffer) {
      throw new Error('Offer not found or could not be updated');
    }
    return updatedOffer;
  }

  async delete(id: string) {
    const deletedOffer = await this.offerModel.findByIdAndDelete(id).exec();
    if (!deletedOffer) {
      throw new Error('Offer not found or could not be deleted');
    }
    return deletedOffer;
  }
}
