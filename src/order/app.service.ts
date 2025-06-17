import { Injectable } from '@nestjs/common';
import { AppSchema } from './schema/app.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
@Injectable()
export class AppReviewService {
  constructor(@InjectModel('App') private readonly App: Model<AppSchema>) {}

  async feedback(body, user_id, type) {
    body.user_id = user_id;
    body.type = type;

    let data = await this.App.findOne({ user_id: user_id, type: type }).exec();
    // console.log(data);
    // if (!data) {
    return await this.App.create({ ...body });
    // } else {
    //   return 'ALREADY_EXIST';
    // }
  }

  async appFeedbackListing(
    type: string,
    page: number = 1,
    limit: number = 10,
    baseUrl: string, // e.g., '/api/app-feedback-listing'
  ) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.App.find({ type }).skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.App.countDocuments({ type }),
    ]);

    const totalPages = Math.ceil(total / limit);

    // Build pagination URLs
    const buildUrl = (p: number) =>
      `${baseUrl}?type=${type}&page=${p}&limit=${limit}`;

    return {
      data,
      total,
      page,
      limit,
      totalPages,
      previousPageUrl: page > 1 ? buildUrl(page - 1) : null,
      nextPageUrl: page < totalPages ? buildUrl(page + 1) : null,
    };
  }
}
