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
import { Restaurant } from 'src/food/restaurant/entities/restaurant.entity';
import { Types } from 'mongoose';

@Injectable()
export class ReviewService {
  constructor(
    @InjectModel(Review.name) private reviewModel: Model<Review>,
    @InjectModel(Order.name) private orderModel: Model<Order>,
    @InjectModel(FoodOrder.name) private foodOrderModel: Model<FoodOrder>,
    @InjectModel(DishItem.name) private dishItemModel: Model<DishItem>,
    @InjectModel(Rider.name) private readonly riderModel: Model<Rider>,
    @InjectModel('Restaurant')
    private readonly restaurantModel: Model<Restaurant>,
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
    review: string,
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
        order.rider_feedback = review; // Save rider feedback
      } else {
        order.customer_feedback = review; // Save customer feedback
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

  async createfoodorderreview(dto: CreateReviewDto) {
    const {
      food_review,
      food_rating,
      user_id,
      order_id,
      type,
      rider_id,
      restaurant_id,
      review_to_rider,
      images,
      taste_rating,
      packaging_rating,
      value_rating,
    } = dto;

    if (type !== 'Food-Rest') {
      return {
        statusCode: 400,
        message: 'This endpoint only accepts Food-Rest type reviews.',
        data: null,
      };
    }

    // Convert all IDs to mongoose ObjectId
    const userObjectId = new mongoose.Types.ObjectId(user_id);
    const orderObjectId = new mongoose.Types.ObjectId(order_id);
    const riderObjectId = new mongoose.Types.ObjectId(rider_id);
    const restaurantObjectId = new mongoose.Types.ObjectId(restaurant_id);

    // 🔍 Check if review already exists
    const existingReview = await this.reviewModel.findOne({
      order_id: orderObjectId,
      type: 'Food-Rest',
    });

    if (existingReview) {
      return {
        statusCode: 400,
        message: 'Review already exists for this food order.',
        data: null,
      };
    }

    // ✅ Create and save review
    const reviewDoc = new this.reviewModel({
      food_review,
      food_rating,
      user_id: userObjectId,
      order_id: orderObjectId,
      type,
      rider_id: riderObjectId,
      restaurant_id: restaurantObjectId,
      review_to_rider,
      images,
      taste_rating,
      packaging_rating,
      value_rating,
    });

    const savedReview = await reviewDoc.save();

    // ✅ Update food order
    await this.foodOrderModel.findByIdAndUpdate(orderObjectId, {
      $set: {
        taste_rating,
        packaging_rating,
        value_rating,
        food_review,
        food_rating,
      },
    });

    // ✅ Update restaurant rating averages
    const allReviews = await this.reviewModel.find({
      restaurant_id: restaurantObjectId,
      type: 'Food-Rest',
    });

    const total = allReviews.length;

    const tasteSum = allReviews.reduce(
      (acc, r) => acc + (r.taste_rating || 0),
      0,
    );
    const packagingSum = allReviews.reduce(
      (acc, r) => acc + (r.packaging_rating || 0),
      0,
    );
    const valueSum = allReviews.reduce(
      (acc, r) => acc + (r.value_rating || 0),
      0,
    );
    const foodRatingSum = allReviews.reduce(
      (acc, r) => acc + (r.food_rating || 0),
      0,
    );

    await this.restaurantModel.findByIdAndUpdate(restaurantObjectId, {
      $set: {
        taste_rating_avg: +(tasteSum / total).toFixed(1),
        packaging_rating_avg: +(packagingSum / total).toFixed(1),
        value_rating_avg: +(valueSum / total).toFixed(1),
        food_rating_avg: +(foodRatingSum / total).toFixed(1),
        total_food_reviews: total,
      },
    });

    return {
      statusCode: 200,
      message: 'Review submitted successfully.',
      data: savedReview,
    };
  }
  async getRestaurantFoodReviews(restaurantId: string, limit: number = 10) {
    if (!Types.ObjectId.isValid(restaurantId)) {
      return {
        statusCode: 400,
        message: 'Invalid restaurant ID format',
        data: null,
      };
    }

    const reviews = await this.reviewModel
      .find({
        restaurant_id: new Types.ObjectId(restaurantId),
        type: 'Food-Rest',
      })
      .select(
        '_id food_rating food_review taste_rating packaging_rating value_rating images user_id restaurant_id createdAt order_id',
      ) // Add createdAt to select
      .populate({
        path: 'user_id',
        select: '_id name profile_pic gender',
      })
      .populate({
        path: 'restaurant_id',
        select:
          '_id name address location veg_non_veg food_rating_avg packaging_rating_avg taste_rating_avg total_food_reviews value_rating_avg banner about',
      })
      .populate({
        path: 'order_id',
        select: '_id cart_items',
      })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    // Collect all food_item_ids from cart_items
    const allFoodItemIds = new Set<string>();
    for (const review of reviews) {
      const cartItems = (review.order_id as any)?.cart_items || [];
      cartItems.forEach((ci: any) => {
        if (ci.food_item_id) {
          allFoodItemIds.add(ci.food_item_id.toString());
        }
      });
    }

    // Fetch item details
    const items = await this.dishItemModel
      .find({ _id: { $in: Array.from(allFoodItemIds) } })
      .select('_id name image veg_nonveg')
      .lean();

    const itemMap = new Map<string, any>();
    items.forEach((item) => {
      itemMap.set(item._id.toString(), item);
    });

    const resturantReview = await this.restaurantModel.findById([
      new Types.ObjectId(restaurantId),
    ]);

    const overall_review = {
      food_rating: resturantReview?.food_rating_avg,
      food_review: resturantReview.packaging_rating_avg,
      taste_rating: resturantReview.taste_rating_avg,
      packaging_rating: resturantReview.total_food_reviews,
      value_rating: resturantReview.value_rating_avg,
    };

    // Format response
    const formatted = reviews.map((r) => {
      const order = r.order_id as any;
      const cartItems = (order?.cart_items || []).map((ci: any) => {
        const item = itemMap.get(ci.food_item_id?.toString());
        return {
          food_item_id: ci.food_item_id,
          food_item_price: ci.food_item_price,
          quantity: ci.quantity,
          food_item_name: item?.name || null,
          food_item_image: item?.image || null,
          veg_nonveg: item?.veg_nonveg || null,
        };
      });

      return {
        _id: r._id,
        food_rating: r.food_rating,
        food_review: r.food_review,
        taste_rating: r.taste_rating,
        packaging_rating: r.packaging_rating,
        value_rating: r.value_rating,
        images: r.images,
        customer: r.user_id,
        restaurant: r.restaurant_id,
        createdAt: r.createdAt,
        order: {
          _id: order?._id,
          cart_items: cartItems,
        },
      };
    });

    return {
      overall_review: overall_review,
      data: formatted,
    };
  }
}
