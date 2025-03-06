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
      createOfferDto.restaurant_id = getObjectId(createOfferDto.restaurant_id);
      createOfferDto.expiresAt = expiresAt;
      let createdOffer = new this.offerModel({ ...createOfferDto });
      createdOffer = await createdOffer.save();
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
      const offers = await this.offerModel
        .aggregate([
          {
            $match: {
              restaurant_id: getObjectId(restaurant_id),
            },
          },
        ])
        .exec();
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
  async recomendedOffer(restaurant_id) {
    const session = this.offerModel.startSession();
    (await session).startTransaction();
    try {
      const offers = await this.offerModel
        .aggregate([
          {
            $match: {
              restaurant_id: getObjectId(restaurant_id),
              recomended: true,
            },
          },
        ])
        .exec();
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

  async update(updateOfferDto: UpdateOfferDto) {
<<<<<<< HEAD
    const session = this.offerModel.db.startSession();
    try {
      const updatedOffer = await this.offerModel
        .findByIdAndUpdate(
          {
            _id: getObjectId(updateOfferDto.offer_id),
          },
          {
            ...UpdateOfferDto,
          },
          {
            new: true,
          },
        )
        .exec();
      (await session).commitTransaction();
      (await session).endSession();
      return updatedOffer;
    } catch (err) {
      (await session).abortTransaction();
      (await session).endSession();
      throw new Error();
    } finally {
      (await session).endSession();
=======

    let session=  await this.offerModel.db.startSession();
    try{
      await session.startTransaction()
      let updatedOffer = await this.offerModel.findOneAndUpdate({
        "_id":getObjectId(updateOfferDto.offer_id)
      },{
        $set:{...updateOfferDto}
      },{
        new:true
      });
      await session.commitTransaction();
      await session.endSession();
      return updatedOffer;
    }
    catch(err){
      await session.abortTransaction();
      await session.endSession();
      throw new Error();
    }
    finally{
      await session.endSession();
>>>>>>> a2c72e84f5fd2838e90527b9b7dc093249c00301
    }
  }

  async delete(id: string) {
    const deletedOffer = await this.offerModel.findByIdAndDelete(id).exec();
    if (!deletedOffer) {
      throw new Error('Offer not found or could not be deleted');
    }
    return deletedOffer;
  }
<<<<<<< HEAD
=======

  async search(body){
    const session= await this.offerModel.db.startSession();
    await session.startTransaction()
    let data:any=[];
    try{
   

      if(body.recomended){
   
        const searchNumber = Number(body.search);
        const isNumberSearch = !isNaN(searchNumber); 
      data= await this.offerModel.find({ 
        $or: [
            { "title": { $regex: body.search, $options: 'i' } },
            { "discount_type": { $regex: body.search, $options: 'i' } },
            { "description": { $regex: body.search, $options: 'i' } },
            ...(isNumberSearch ? [
              { 
                  $expr: { 
                      $regexMatch: { 
                          input: { $toString: "$discount_price" }, 
                          regex: `${searchNumber}`, 
                          options: "i" 
                      } 
                  } 
              },
              { 
                  $expr: { 
                      $regexMatch: { 
                          input: { $toString: "$discount_percentage" }, 
                          regex: `${searchNumber}`, 
                          options: "i" 
                      } 
                  } 
              }
          ] : [])
        ],
        "recomended": body.recomended,
        "restaurant_id": getObjectId(body.restaurant_id)
    });
      }
      else{
        const searchNumber = Number(body.search);
        const isNumberSearch = !isNaN(searchNumber); 
       data= await this.offerModel.find({
        $or: [
            { "title": { $regex: body.search, $options: 'i' } },
            { "discount_type": { $regex: body.search, $options: 'i' } },
            { "description": { $regex: body.search, $options: 'i' } },
            ...(isNumberSearch ? [
                { 
                    $expr: { 
                        $regexMatch: { 
                            input: { $toString: "$discount_price" }, 
                            regex: `${searchNumber}`, 
                            options: "i" 
                        } 
                    } 
                },
                { 
                    $expr: { 
                        $regexMatch: { 
                            input: { $toString: "$discount_percentage" }, 
                            regex: `${searchNumber}`, 
                            options: "i" 
                        } 
                    } 
                }
            ] : [])
        ],
        "restaurant_id": getObjectId(body.restaurant_id)
    });
    
    }
    await session.commitTransaction();
    await session.endSession();

    return data?data:[]
  }
    catch(err){
     await session.abortTransaction();
     await session.endSession();
     return new Error();
    }
    finally{
     session.endSession();
    }


  }
>>>>>>> a2c72e84f5fd2838e90527b9b7dc093249c00301
}
