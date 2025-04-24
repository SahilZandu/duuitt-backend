import { Controller, Post, Get, Param, Body, Req } from '@nestjs/common';
import { ReviewService } from './review.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('reviews')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Post()
  async createReview(@Body() createReviewDto: CreateReviewDto, @Req() req) {
    try {
      if (
        (createReviewDto.review_to_rider == null ||
          createReviewDto.review_to_rider == false) &&
        createReviewDto.type == 'FOOD' &&
        !createReviewDto.restaurant_id
      ) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Restaurant id is required',
        };
      }

      const data = await this.reviewService.createReview(
        createReviewDto,
        req.user.id,
      );
      if (data == 'ALREADY_EXIST') {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'User already give review to this order',
        };
      }
      return {
        statusCode: 200,
        data: data,
        message: 'Review submitted successfully',
        status: 'success',
      };
    } catch (error) {
      return _500_error;
    }
  }

  @Get()
  async getAllReviews() {
    try {
      const data = await this.reviewService.findAll();
      return {
        statusCode: 200,
        data: data,
        message: 'Reviews retrieved successfully',
        status: 'success',
      };
    } catch (error) {
      return _500_error;
    }
  }

  @Post('/get')
  async getReviewById(@Body() body: any, @Req() req: any) {
    try {
      if (!body.order_id) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Order id is required',
        };
      }

      const data = await this.reviewService.findOne(body.order_id);
      return {
        statusCode: 200,
        data: data,
        message: 'Review retrieved successfully',
        status: 'success',
      };
    } catch (error) {
      return _500_error;
    }
  }

  @Post('/restaurant-review')
  async getRestaurantReview(@Body() body: any, @Req() req: any) {
    try {
      if (!body.restaurant_id) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Restaurant id is required',
        };
      }

      const data = await this.reviewService.getRestaurantReview(
        body.restaurant_id,
        body.limit,
      );
      return {
        statusCode: 200,
        data: data,
        message: 'Review retrieved successfully',
        status: 'success',
      };
    } catch (error) {
      return _500_error;
    }
  }

  @Get('rider/:riderId/stats')
  async getRiderStats(@Param('riderId') riderId: string) {
    const stats = await this.reviewService.getRiderReviewStats(riderId);

    return {
      statusCode: 200,
      status: 'success',
      message:
        stats.totalReviews > 0
          ? 'Rider review stats fetched'
          : 'No reviews found for this rider',
      data: stats,
    };
  }
}
