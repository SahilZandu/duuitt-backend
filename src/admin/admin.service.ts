import { Injectable } from '@nestjs/common';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { Admin } from './entities/admin.entity';

import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { AuthService } from '../auth/auth.service';
import {
  decryptPassword,
  encryptPassword,
} from 'src/common/utilities/encrypting_&_decrypting_password';
import { Rider } from 'src/riders/entities/rider.schema';
import { Customer } from 'src/customer/schemas/customer.schema';
import { Order } from 'src/order/schema/order.schema';
import { Payment } from 'src/payment/schemas/payment.schema';
import { BannerDto } from 'src/food/vendor/dto/banner.dto';
import { Banner } from 'src/food/vendor/entities/banner.schema';
@Injectable()
export class AdminService {
  constructor(
    @InjectModel(Admin.name) private readonly adminModel: Model<Admin>,
    @InjectModel(Rider.name) private readonly RiderModel: Model<Rider>,
    @InjectModel(Customer.name) private readonly CustomerModel: Model<Customer>,
    @InjectModel(Order.name) private readonly OrderModel: Model<Order>,
    @InjectModel(Payment.name) private readonly PaymentModel: Model<Payment>,
    @InjectModel(Banner.name) private readonly BannerModel: Model<Banner>,




    private readonly authService: AuthService,
  ) { }
  async create(createAdminDto: CreateAdminDto, request) {
    console.log(request, ' this isthe data');
    let admin = await this.adminModel.findOne({ email: 'admin@example.com' }).exec();
    if (admin) {
      return 'ALREADY_EXIST';
    } else {
      let enc = await encryptPassword(createAdminDto.password);
      let admin = new this.adminModel({
        email: createAdminDto.email,
        password: enc,
        phone: createAdminDto.phone,
      });
      admin = await admin.save();
      request.user = admin;
      request.body.type = 'admin';
      let user = await this.authService.login(request);
      user.access_token = request.user.token;
      return user;
    }
  }

  async login(email, password, request) {
    let data = await this.adminModel.findOne({ email: email }).exec();

    if (!data) {
      return 'NOT_FOUND';
    }
    let enc = await decryptPassword(data.password, password);
    if (password != enc) {
      return 'PASSWORD_NOT_FOUND';
    }
    request.user = data;
    request.body.type = 'admin';
    let user = await this.authService.login(request);
    user.access_token = request.user.token;
    return user;
    return data;
  }

  findAll() {
    return `This action returns all admin`;
  }

  findOne(id: number) {
    return `This action returns a #${id} admin`;
  }

  update(id: number, updateAdminDto: UpdateAdminDto) {
    return `This action updates a #${id} admin`;
  }

  remove(id: number) {
    return `This action removes a #${id} admin`;
  }

  async info() {
    return await this.adminModel.findOne({}).select('email phone -_id').exec();
  }
  async dashboardInfo(startDate?: string, endDate?: string) {
    try {
      const dateFilter = startDate && endDate ? {
        createdAt: {
          $gte: new Date(`${startDate}T00:00:00.000Z`),
          $lte: new Date(`${endDate}T23:59:59.999Z`),
        }
      } : {};

      const [
        totalOrders,
        totalPayments,
        totalCustomers,
        totalRiders,
        recentOrders,
        totalRevenueAgg,
        dailyRevenueAgg
      ] = await Promise.all([
        this.OrderModel.countDocuments(dateFilter),
        this.PaymentModel.countDocuments(dateFilter),
        this.CustomerModel.countDocuments(dateFilter),
        this.RiderModel.countDocuments({ is_profile_completed: true }),
        this.OrderModel.find(dateFilter)
          .sort({ createdAt: -1 })
          .limit(20)
          .populate({
            path: 'customer_id',
            select: 'name' // include only customer name
          })
          .populate({
            path: 'rider_id',
            select: 'name' // include only rider name
          }),
        // ✅ Total revenue sum WITH date filter
        this.PaymentModel.aggregate([
          { $match: dateFilter },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]),
        // ✅ Daily revenue breakdown WITH date filter
        this.PaymentModel.aggregate([
          { $match: dateFilter },
          {
            $group: {
              _id: {
                $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
              },
              total: { $sum: '$amount' }
            }
          },
          { $sort: { _id: 1 } }
        ])
      ]);

      const totalRevenue = totalRevenueAgg[0]?.total || 0;

      const weekly_sales = dailyRevenueAgg.map(item => ({
        name: item._id,    // e.g., '2025-05-01'
        sales: item.total  // total revenue on that day
      }));

      return {
        totalOrders,
        totalPayments,
        totalCustomers,
        totalRiders,
        recentOrders,
        revenue: totalRevenue,
        weekly_sales
      };

    } catch (error) {
      console.error('Dashboard Info Error:', error);
      throw new Error('Failed to fetch dashboard info');
    }
  }
  async createBanner(bannerDto: BannerDto): Promise<Banner> {
    const { image_urls, title } = bannerDto;

    // Optional: Prevent duplicate images (globally) if needed
    let banner = await this.BannerModel.findOne({});

    if (banner) {
      const newImages = image_urls.filter((img) => !banner.image_urls.includes(img));
      if (newImages.length > 0) {
        banner.image_urls.push(...newImages);
        if (title) banner.title = title;
        await banner.save();
      }
      return banner;
    }

    const newBanner = new this.BannerModel({ image_urls, title });
    return await newBanner.save();
  }


  // admin.service.ts
  async getBanners(): Promise<Banner[]> {
    try {
      const banners = await this.BannerModel.find()
        .sort({ createdAt: -1 })
        .lean();

      return banners;
    } catch (error) {
      console.error('Error in getBanners:', error);
      throw new Error('Failed to fetch banners');
    }
  }

  async deleteBanner(id: string): Promise<boolean> {
    try {
      const result = await this.BannerModel.findByIdAndDelete(id);
      return !!result; // true if deleted, false if not found
    } catch (error) {
      console.error('Error in deleteBanner:', error);
      throw new Error('Failed to delete banner');
    }
  }








}
