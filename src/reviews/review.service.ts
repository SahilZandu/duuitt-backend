import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as mongoose from 'mongoose'; // ✅ This is needed for `mongoose.Types.ObjectId`
import { CreateReviewDto } from './dto/create-review.dto';
import { Review } from './schemas/review.schema';
import { _500_error, getObjectId } from 'src/common/utilities/500';
import { Order } from 'src/order/schema/order.schema';
import { FoodOrder } from '../food/food-order/entities/food-order.entity';
import { DishItem } from '../food/dish-items/entities/dish-item.entity';
import { Rider } from 'src/riders/entities/rider.schema';

@Injectable()
export class ReviewService {
  constructor(
    @InjectModel(Review.name) private reviewModel: Model<Review>,
    @InjectModel(Order.name) private orderModel: Model<Order>,
    @InjectModel(FoodOrder.name) private foodOrderModel: Model<FoodOrder>,
    @InjectModel(DishItem.name) private dishItemModel: Model<DishItem>,
    @InjectModel(Rider.name) private readonly riderModel: Model<Rider>,
  ) {}

  async createReview(createReviewDto: CreateReviewDto, user_id) {
    let session;
    try {
      session = await this.reviewModel.db.startSession();
      session.startTransaction();
      if (createReviewDto.review_to_rider == true) {
        let data = await this.reviewModel.findOne({
          user_id: getObjectId(user_id),
          order_id: getObjectId(createReviewDto.order_id),
        });
        if (data) {
          return 'ALREADY_EXIST';
        }
      }

      const createdReview = new this.reviewModel({
        ...createReviewDto,
        user_id: getObjectId(user_id),
        rider_id: getObjectId(createReviewDto.rider_id),
        restaurant_id: createReviewDto.restaurant_id
          ? getObjectId(createReviewDto.restaurant_id)
          : null,
        order_id: getObjectId(createReviewDto.order_id),
      });
      await createdReview.save();
      await session.commitTransaction();
      return createdReview;
    } catch (error) {
      if (session) {
        await session.abortTransaction();
      }
      return _500_error;
    } finally {
      if (session) {
        session.endSession();
      }
    }
  }

  // Code add my shivendra
  // Service for adding review feedback to the order table
  async addReviewFeedbackToOrder(
    order_id: string,
    rating: number,
    feedback: string,
    review_to_rider: boolean,
  ) {
    try {
      // Find the order by ID
      const order = await this.orderModel.findById(order_id);

      // If order doesn't exist, return an error
      if (!order) {
        return {
          statusCode: 400,
          status: 'error',
          message: 'Order not found',
          data: null,
        };
      }

      // If the review is for the rider, set rider_feedback
      if (review_to_rider) {
        order.rider_feedback = feedback; // Save rider feedback
      } else {
        order.customer_feedback = feedback; // Save customer feedback
      }

      // Set the rating for the rider
      order.rating_to_rider = rating;

      // Save the updated order with feedback and rating
      await order.save();

      return {
        statusCode: 200,
        status: 'success',
        message: 'Review and feedback saved successfully',
        data: order,
      };
    } catch (error) {
      console.error(error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'An error occurred while saving review feedback',
        data: null,
      };
    }
  }

  // Method to update rider review stats
  async updateRiderReviewStats(
    rider_id: mongoose.Schema.Types.ObjectId,
    rating: number,
  ) {
    try {
      // Step 1: Find the rider by their ID in the database
      const rider = await this.riderModel.findById(rider_id);

      // Step 2: Check if the rider exists in the database
      //  console.log('Rider:', rider); // Log the retrieved rider object for debugging
      if (!rider) {
        console.log('Rider not found'); // If rider doesn't exist, log it
        return {
          statusCode: 400,
          status: 'error',
          message: 'Rider not found',
          data: null,
        };
      }

      // Step 4: Log initial values of review_count and average_rating
      //    console.log('Initial review_count:', rider.review_count); // Log current review count
      //  console.log('Initial average_rating:', rider.average_rating); // Log current average rating

      // Step 5: Initialize review_count and average_rating if they are undefined or null
      if (!rider.review_count) rider.review_count = 0; // Set default review count if not set
      if (!rider.average_rating) rider.average_rating = 0; // Set default average rating if not set

      // Step 6: Update review count and calculate the new average rating
      rider.review_count += 1; // Increment review count
      rider.average_rating =
        (rider.average_rating * (rider.review_count - 1) + rating) /
        rider.review_count; // Calculate new average rating

      // Step 7: Log the updated review_count and average_rating for debugging
      // console.log('Updated review_count:', rider.review_count); // Log the updated review count
      //  console.log('Updated average_rating:', rider.average_rating); // Log the updated average rating

      // Step 8: Save the updated rider document to the database
      const updatedRider = await rider.save(); // Save the changes to the rider document

      // Step 9: Log the updated rider object to confirm the save
      // console.log('Updated Rider:', updatedRider); // Log the updated rider object after saving

      // Step 10: Return success response with the updated rider information
      return {
        statusCode: 200,
        status: 'success',
        message: 'Rider review stats updated successfully',
        data: updatedRider,
      };
    } catch (error) {
      // Step 11: Handle any errors and log them for debugging
      console.error('Error updating rider review stats:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'An error occurred while updating rider stats',
        data: null,
      };
    }
  }

  // Code add my shivendra   End

  async findAll() {
    const session = await this.reviewModel.db.startSession();
    session.startTransaction();
    try {
      let data = await this.reviewModel
        .aggregate([
          {
            $lookup: {
              from: 'orders',
              localField: 'order_id',
              foreignField: '_id',
              as: 'order_info',
            },
          },
          {
            $unwind: {
              path: '$order_info',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: 'foodorders',
              localField: 'order_id',
              foreignField: '_id',
              as: 'food_order_info',
            },
          },
          {
            $unwind: {
              path: '$food_order_info',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: 'dishitems',
              localField: 'food_order_info.cart_items.food_item_id',
              foreignField: '_id',
              as: 'dish_items',
            },
          },
          {
            $unwind: {
              path: '$dish_items',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $project: {
              _id: 1,
              feedback: 1,
              type: 1,
              rating: 1,
              userId: 1,
              order_id: 1,
              order_info: {
                $cond: {
                  if: { $in: ['$type', ['RIDER', 'PARCEL']] },
                  then: '$order_info',
                  else: null,
                },
              },
              food_order_info: {
                $cond: {
                  if: { $eq: ['$type', 'ORDER_ITEM'] },
                  then: {
                    $mergeObjects: [
                      '$food_order_info',
                      {
                        dish_items: '$dish_items',
                      },
                    ],
                  },
                  else: null,
                },
              },
            },
          },
        ])
        .exec();
      session.commitTransaction();
      session.endSession();
    } catch (error) {
      session.abortTransaction();
      session.endSession();
    }
  }

  async findOne(order_id) {
    let session = await this.reviewModel.startSession();
    session.startTransaction();
    try {
      const reviews = await this.reviewModel
        .aggregate([
          { $match: { order_id: getObjectId(order_id) } },
          {
            $lookup: {
              from: 'orders',
              localField: 'order_id',
              foreignField: '_id',
              as: 'order_info',
            },
          },
          {
            $unwind: {
              path: '$order_info',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: 'foodorders',
              localField: 'order_id',
              foreignField: '_id',
              as: 'food_order_info',
            },
          },
          {
            $unwind: {
              path: '$food_order_info',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: 'dishitems',
              localField: 'food_order_info.cart_items.food_item_id',
              foreignField: '_id',
              as: 'dish_items',
            },
          },
          {
            $unwind: {
              path: '$dish_items',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $project: {
              _id: 1,
              feedback: 1,
              type: 1,
              rating: 1,
              userId: 1,
              order_id: 1,
              order_info: {
                $cond: {
                  if: { $in: ['$type', ['RIDER', 'PARCEL']] },
                  then: '$order_info',
                  else: null,
                },
              },
              food_order_info: {
                $cond: {
                  if: { $eq: ['$type', 'ORDER_ITEM'] },
                  then: {
                    $mergeObjects: [
                      '$food_order_info',
                      {
                        dish_items: '$dish_items',
                      },
                    ],
                  },
                  else: null,
                },
              },
            },
          },
        ])
        .exec();
      session.commitTransaction();
      return reviews.length > 0 ? reviews[0] : null;
    } catch (err) {
      session.abortTransaction();
    } finally {
      session.endSession();
    }
  }

  async getRestaurantReview(restaurant_id, limit) {
    let session = await this.reviewModel.startSession();
    session.startTransaction();
    try {
      const reviews = await this.reviewModel
        .aggregate([
          { $match: { restaurant_id: getObjectId(restaurant_id) } },
          {
            $lookup: {
              from: 'customers',
              localField: 'user_id',
              foreignField: '_id',
              as: 'customer_info',
            },
          },
          {
            $unwind: {
              path: '$customer_info',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: 'food-order',
              localField: 'order_id',
              foreignField: '_id',
              as: 'food_order_info',
            },
          },
          {
            $unwind: {
              path: '$food_order_info',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: 'dish-item',
              localField: 'food_order_info.cart_items.food_item_id',
              foreignField: '_id',
              as: 'dish_items',
            },
          },
          // {
          //   $unwind: {
          //     path: '$dish_items',
          //     preserveNullAndEmptyArrays: true,
          //   },
          // },

          {
            $project: {
              _id: 1,
              feedback: 1,
              type: 1,
              rating: 1,
              userId: 1,
              order_id: 1,
              review: 1,
              customer_info: 1,
              dish_items: 1,
              food_order_info: 1,
              createdAt: 1,
            },
          },
          { $sort: { createdAt: -1 } }, // Order by createdAt descending
          //    { $skip: skip }, // Pagination: skip records
          { $limit: limit },
        ])
        .exec();
      session.commitTransaction();
      return reviews;
    } catch (err) {
      session.abortTransaction();
    } finally {
      session.endSession();
    }
  }

  async getRiderReviewStats(riderId: string) {
    const result = await this.reviewModel.aggregate([
      {
        $match: {
          rider_id: new mongoose.Types.ObjectId(riderId),
          review_to_rider: true,
          type: { $in: ['RIDE', 'PARCEL'] },
        },
      },
      {
        $group: {
          _id: '$rider_id',
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'riders',
          localField: '_id',
          foreignField: '_id',
          as: 'riderDetails',
        },
      },
      {
        $unwind: {
          path: '$riderDetails',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          rider_id: '$_id',
          averageRating: { $round: ['$averageRating', 2] },
          totalReviews: 1,
          name: '$riderDetails.name',
          email: '$riderDetails.email',
          phone: '$riderDetails.phone',
        },
      },
    ]);

    if (result.length === 0) {
      return {
        rider_id: riderId,
        averageRating: 0,
        totalReviews: 0,
        name: null,
        email: null,
        phone: null,
      };
    }

    return result[0];
  }
}
