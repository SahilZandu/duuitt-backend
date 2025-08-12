import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { Offer } from './schemas/offer.schema';
import { getObjectId } from 'src/common/utilities/500';
import { Restaurant } from 'src/food/restaurant/entities/restaurant.entity';

@Injectable()
export class OfferService {
  constructor(
    @InjectModel(Offer.name) private offerModel: Model<Offer>,
    @InjectModel(Restaurant.name) private restaurantModel: Model<Restaurant>,
  ) {}

  async create(createOfferDto: CreateOfferDto) {
    const session = await this.offerModel.startSession();
    session.startTransaction();

    try {
      console.log('[CREATE OFFER] Start', createOfferDto);

      // Set default expiry date if not provided
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      // ✅ Handle optional restaurant_id
      if (createOfferDto.restaurant_id) {
        console.log(
          '[CREATE OFFER] Converting restaurant_id to ObjectId:',
          createOfferDto.restaurant_id,
        );
        createOfferDto.restaurant_id = getObjectId(
          createOfferDto.restaurant_id,
        );
      } else {
        console.log('[CREATE OFFER] No restaurant_id provided, deleting...');
        delete createOfferDto.restaurant_id;
      }

      // ✅ Set default expiresAt if not already set
      // if (!createOfferDto.expiresAt) {
      //   console.log('[CREATE OFFER] Setting default expiresAt:', expiresAt);
      //   createOfferDto.expiresAt = expiresAt;
      // }

      console.log('[CREATE OFFER] Final DTO before save:', createOfferDto);

      let createdOffer = new this.offerModel({ ...createOfferDto });

      console.log('[CREATE OFFER] Created Offer object, saving to DB...');
      createdOffer = await createdOffer.save();

      await session.commitTransaction();
      session.endSession();

      console.log('[CREATE OFFER] Offer saved successfully:', createdOffer);
      return createdOffer;
    } catch (err) {
      await session.abortTransaction();
      session.endSession();

      console.error('[CREATE OFFER] Error:', err);
      throw err;
    }
  }

  async findAll(restaurant_id?: string, user_type?: string) {
    const session = await this.offerModel.startSession();
    session.startTransaction();

    try {
      const matchStage: any = {};

      if (user_type !== 'admin' && restaurant_id) {
        const restaurant = await this.restaurantModel
          .findById(restaurant_id)
          .select('vendor_id')
          .lean();

        if (!restaurant) {
          throw new Error('Restaurant not found');
        }

        const vendorId = restaurant.vendor_id;

        matchStage.$or = [
          { restaurant_id: getObjectId(restaurant_id) },
          { vendor_id: getObjectId(vendorId) },
        ];

        // ===== START: Vendor-specific expiry filter =====
        const now = new Date();
        matchStage.status = true; // Only active offers
        matchStage.$and = [
          {
            $or: [
              { 'usage_conditions.valid_from': { $exists: false } },
              { 'usage_conditions.valid_from': { $lte: now } },
            ],
          },
          {
            $or: [
              { 'usage_conditions.valid_until': { $exists: false } },
              { 'usage_conditions.valid_until': { $gte: now } },
            ],
          },
        ];
        // ===== END: Vendor-specific expiry filter =====
      }

      const offers = await this.offerModel
        .aggregate([{ $match: matchStage }, { $sort: { createdAt: -1 } }])
        .session(session)
        .exec();

      await session.commitTransaction();
      return offers;
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      await session.endSession();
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
    const session = await this.offerModel.db.startSession();
    console.log('[UPDATE OFFER] Starting update process...');

    try {
      await session.startTransaction();
      console.log('[UPDATE OFFER] Transaction started');

      const offerId = getObjectId(updateOfferDto.offer_id);
      console.log('[UPDATE OFFER] Converted offer_id to ObjectId:', offerId);

      // Build safe update payload
      const updatePayload = { ...updateOfferDto };
      delete updatePayload.offer_id;

      // Sanitize restaurant_id if it's an empty string
      if (updatePayload.restaurant_id === '') {
        delete updatePayload.restaurant_id;
      }

      // Sanitize vendor_id if it's an empty string
      if (updatePayload.vendor_id === '') {
        delete updatePayload.vendor_id;
      }

      console.log('[UPDATE OFFER] Final update payload:', updatePayload);

      const updatedOffer = await this.offerModel.findOneAndUpdate(
        { _id: offerId },
        { $set: updatePayload },
        { new: true, session },
      );

      console.log('[UPDATE OFFER] Offer updated:', updatedOffer);

      await session.commitTransaction();
      console.log('[UPDATE OFFER] Transaction committed');

      return updatedOffer;
    } catch (err) {
      console.error('[UPDATE OFFER] Error occurred:', err);
      await session.abortTransaction();
      throw new Error('Failed to update offer');
    } finally {
      await session.endSession();
      console.log('[UPDATE OFFER] Session ended');
    }
  }

  async delete(id: string) {
    const deletedOffer = await this.offerModel.findByIdAndDelete(id).exec();
    if (!deletedOffer) {
      throw new Error('Offer not found or could not be deleted');
    }
    return deletedOffer;
  }

  async search(body) {
    const session = await this.offerModel.db.startSession();
    await session.startTransaction();
    let data: any = [];
    try {
      if (body.recomended) {
        const searchNumber = Number(body.search);
        const isNumberSearch = !isNaN(searchNumber);
        data = await this.offerModel.find({
          $or: [
            { title: { $regex: body.search, $options: 'i' } },
            { discount_type: { $regex: body.search, $options: 'i' } },
            { description: { $regex: body.search, $options: 'i' } },
            ...(isNumberSearch
              ? [
                  {
                    $expr: {
                      $regexMatch: {
                        input: { $toString: '$discount_price' },
                        regex: `${searchNumber}`,
                        options: 'i',
                      },
                    },
                  },
                  {
                    $expr: {
                      $regexMatch: {
                        input: { $toString: '$discount_percentage' },
                        regex: `${searchNumber}`,
                        options: 'i',
                      },
                    },
                  },
                ]
              : []),
          ],
          recomended: body.recomended,
          restaurant_id: getObjectId(body.restaurant_id),
        });
      } else {
        const searchNumber = Number(body.search);
        const isNumberSearch = !isNaN(searchNumber);
        data = await this.offerModel.find({
          $or: [
            { title: { $regex: body.search, $options: 'i' } },
            { discount_type: { $regex: body.search, $options: 'i' } },
            { description: { $regex: body.search, $options: 'i' } },
            ...(isNumberSearch
              ? [
                  {
                    $expr: {
                      $regexMatch: {
                        input: { $toString: '$discount_price' },
                        regex: `${searchNumber}`,
                        options: 'i',
                      },
                    },
                  },
                  {
                    $expr: {
                      $regexMatch: {
                        input: { $toString: '$discount_percentage' },
                        regex: `${searchNumber}`,
                        options: 'i',
                      },
                    },
                  },
                ]
              : []),
          ],
          restaurant_id: getObjectId(body.restaurant_id),
        });
      }
      await session.commitTransaction();
      await session.endSession();

      return data ? data : [];
    } catch (err) {
      await session.abortTransaction();
      await session.endSession();
      return new Error();
    } finally {
      session.endSession();
    }
  }

  async updateVendorOfferStatus(body: {
    offer_id: string;
    is_vendor_accepted: boolean;
  }) {
    const { offer_id, is_vendor_accepted } = body;

    if (!offer_id) throw new Error('offer_id is required');

    const updatedOffer = await this.offerModel.findByIdAndUpdate(
      offer_id,
      {
        $set: { is_vendor_accepted },
      },
      { new: true },
    );

    if (!updatedOffer) {
      throw new Error('Offer not found or update failed');
    }

    return updatedOffer;
  }
}
