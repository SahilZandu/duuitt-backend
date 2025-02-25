import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { Offer } from './schemas/offer.schema';

@Injectable()
export class OfferService {
  constructor(@InjectModel(Offer.name) private offerModel: Model<Offer>) {}

  async create(createOfferDto: CreateOfferDto) {
    const session=this.offerModel.startSession();
     (await session).startTransaction();
    try{
      const createdOffer = new this.offerModel(createOfferDto);
       (await session).commitTransaction();
      return createdOffer.save();
    }
    catch(err){
     (await session).abortTransaction();
    }
    finally{
      (await session).endSession();
    }

  }

  async findAll(restaurant: boolean = false) {
    let session=this.offerModel.startSession();
    (await session).startTransaction();
    try{
      const aggregation = !restaurant
      ? [{ $match: { status: 'active' } }]
      : [{ $match: { status: { $in: ['active', 'inactive'] } } }];
    const offers = await this.offerModel.aggregate(aggregation).exec();
    (await session).commitTransaction();
    return offers;
    }
    catch(err){
     (await session).abortTransaction();
    }
    finally{
     (await session).endSession();
    }


  }

  async findOne(id: string){
   const session=this.offerModel.startSession();
    try{
      (await session).startTransaction();
      const offer = await this.offerModel.findById(id).exec();
      if (!offer) {
        throw new Error('Offer not found');
      }
      (await session).commitTransaction();
      return offer;
    }
    catch(err){
      (await session).abortTransaction();
    }
    finally{
    (await session).endSession();
    }
  }

  async update(id: string, updateOfferDto: UpdateOfferDto){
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
