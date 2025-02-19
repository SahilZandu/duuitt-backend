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
      const user_id = req.user.id;
      createReviewDto.user_id = user_id;
      const data = await this.reviewService.createReview(
        createReviewDto,
        user_id,
      );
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

  @Get(':id')
  async getReviewById(@Param('id') id: string) {
    try {
      const data = await this.reviewService.findOne(id);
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
}
