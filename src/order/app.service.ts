import { Injectable } from '@nestjs/common';
import { AppSchema } from './schema/app.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Rider } from 'src/riders/entities/rider.schema';
import { Customer } from 'src/customer/schemas/customer.schema';
import { Vendor } from 'src/food/vendor/entities/vendor.schema';

@Injectable()
export class AppReviewService {
  constructor(
    @InjectModel('App') private readonly App: Model<AppSchema>,
    @InjectModel('Rider') private readonly riderModel: Model<Rider>,
    @InjectModel('Customer') private readonly customerModel: Model<Customer>,
    @InjectModel(Vendor.name)
    private readonly vendorModel: Model<Vendor>,
  ) {}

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
    baseUrl: string,
  ) {
    const skip = (page - 1) * limit;

    const filter = { type };

    // Fetch paginated feedback entries
    const [feedbacks, total] = await Promise.all([
      this.App.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.App.countDocuments(filter),
    ]);

    // Fetch names from respective models
    const populatedData = await Promise.all(
      feedbacks.map(async (item: any) => {
        let name = '';
        let phone = '';

        if (type === 'rider') {
          const rider = await this.riderModel.findById(item.user_id);
          name = rider ? rider.name : '';
          phone = rider ? String(rider.phone) : '';
        } else if (type === 'customer') {
          const customer = await this.customerModel.findById(item.user_id);
          name = customer ? customer.name : '';
          phone = customer ? String(customer.phone) : '';
        } else if (type === 'vendor') {
          const vendor = await this.vendorModel.findById(item.user_id);
          name = vendor ? vendor.name : '';
          phone = vendor ? String(vendor.phone) : '';
        }

        return {
          ...item.toObject(),
          name,
          phone,
        };
      }),
    );

    const totalPages = Math.ceil(total / limit);
    const buildUrl = (p: number) =>
      `${baseUrl}?type=${type}&page=${p}&limit=${limit}`;

    return {
      data: populatedData,
      total,
      page,
      limit,
      totalPages,
      previousPageUrl: page > 1 ? buildUrl(page - 1) : null,
      nextPageUrl: page < totalPages ? buildUrl(page + 1) : null,
    };
  }
}
