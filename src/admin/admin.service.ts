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
import { FoodOrder } from 'src/food/food-order/entities/food-order.entity';
@Injectable()
export class AdminService {
  constructor(
    @InjectModel(Admin.name) private readonly adminModel: Model<Admin>,
    @InjectModel(Rider.name) private readonly RiderModel: Model<Rider>,
    @InjectModel(Customer.name) private readonly CustomerModel: Model<Customer>,
    @InjectModel(Order.name) private readonly OrderModel: Model<Order>,
    @InjectModel(Payment.name) private readonly PaymentModel: Model<Payment>,
    @InjectModel(Banner.name) private readonly BannerModel: Model<Banner>,
    @InjectModel('FoodOrder') private readonly foodOrderModel: Model<FoodOrder>,

    private readonly authService: AuthService,
  ) {}
  async create(createAdminDto: CreateAdminDto, request) {
    console.log(request, ' this isthe data');
    let admin = await this.adminModel
      .findOne({ email: 'admin@example.com' })
      .exec();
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
  // async dashboardInfo(startDate?: string, endDate?: string) {
  //   try {
  //     const dateFilter =
  //       startDate && endDate
  //         ? {
  //             createdAt: {
  //               $gte: new Date(`${startDate}T00:00:00.000Z`),
  //               $lte: new Date(`${endDate}T23:59:59.999Z`),
  //             },
  //           }
  //         : {};

  //     const [
  //       totalOrders,
  //       totalPayments,
  //       totalCustomers,
  //       totalRiders,
  //       recentOrders,
  //       totalRevenueAgg,
  //       dailyRevenueAgg,
  //     ] = await Promise.all([
  //       this.OrderModel.countDocuments(dateFilter),
  //       this.OrderModel.countDocuments(dateFilter),
  //       this.CustomerModel.countDocuments(dateFilter),
  //       this.RiderModel.countDocuments({ is_profile_completed: true }),
  //       this.OrderModel.find(dateFilter)
  //         .sort({ createdAt: -1 })
  //         .limit(20)
  //         .populate({
  //           path: 'customer_id',
  //           select: 'name', // include only customer name
  //         })
  //         .populate({
  //           path: 'rider_id',
  //           select: 'name', // include only rider name
  //         }),
  //       // ✅ Total revenue sum WITH date filter
  //       this.OrderModel.aggregate([
  //         { $match: dateFilter },
  //         { $group: { _id: null, total: { $sum: '$total_amount' } } },
  //       ]),
  //       // ✅ Daily revenue breakdown WITH date filter
  //       this.OrderModel.aggregate([
  //         { $match: dateFilter },
  //         {
  //           $group: {
  //             _id: {
  //               $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
  //             },
  //             total: { $sum: '$total_amount' },
  //           },
  //         },
  //         { $sort: { _id: 1 } },
  //       ]),
  //     ]);

  //     const totalRevenue = totalRevenueAgg[0]?.total || 0;

  //     const weekly_sales = dailyRevenueAgg.map((item) => ({
  //       name: item._id, // e.g., '2025-05-01'
  //       sales: item.total, // total revenue on that day
  //     }));

  //     return {
  //       totalOrders,
  //       totalPayments,
  //       totalCustomers,
  //       totalRiders,
  //       recentOrders,
  //       revenue: totalRevenue,
  //       weekly_sales,
  //     };
  //   } catch (error) {
  //     console.error('Dashboard Info Error:', error);
  //     throw new Error('Failed to fetch dashboard info');
  //   }
  // }

  async dashboardInfo(startDate?: string, endDate?: string) {
    try {
      // Base date filter
      const dateFilter =
        startDate && endDate
          ? {
              createdAt: {
                $gte: new Date(`${startDate}T00:00:00.000Z`),
                $lte: new Date(`${endDate}T23:59:59.999Z`),
              },
            }
          : {};

      // ✅ Additional filter for completed orders
      const completedOrderFilter = {
        ...dateFilter,
        status: 'completed',
      };

      const [
        orderCount,
        foodOrderCount,
        totalPayments,
        totalCustomers,
        totalRiders,
        orderRecent,
        foodOrderRecent,
        orderRevenueAgg,
        foodOrderRevenueAgg,
        orderDailyRevenueAgg,
        foodOrderDailyRevenueAgg,
      ] = await Promise.all([
        // Orders count
        this.OrderModel.countDocuments(completedOrderFilter),

        // Food orders count
        this.foodOrderModel.countDocuments(completedOrderFilter),

        // Total Payments (count all in foodOrderModel)
        this.foodOrderModel.countDocuments(completedOrderFilter),

        // Total Customers
        this.CustomerModel.countDocuments(dateFilter),

        // Total Riders fix
        this.RiderModel.countDocuments({ is_profile_completed: true }),

        // Recent Orders from OrderModel
        this.OrderModel.find(completedOrderFilter)
          .sort({ createdAt: -1 })
          .populate({ path: 'customer_id', select: 'name' })
          .populate({ path: 'rider_id', select: 'name' }),

        // Recent Orders from foodOrderModel
        this.foodOrderModel
          .find(completedOrderFilter)
          .sort({ createdAt: -1 })
          .populate({ path: 'customer_id', select: 'name' })
          .populate({ path: 'rider_id', select: 'name' }),

        // Total revenue from OrderModel
        this.OrderModel.aggregate([
          { $match: completedOrderFilter },
          { $group: { _id: null, total: { $sum: '$total_amount' } } },
        ]),

        // Total revenue from foodOrderModel
        this.foodOrderModel.aggregate([
          { $match: completedOrderFilter },
          { $group: { _id: null, total: { $sum: '$total_amount' } } },
        ]),

        // Daily revenue from OrderModel
        this.OrderModel.aggregate([
          { $match: completedOrderFilter },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              total: { $sum: '$total_amount' },
            },
          },
          { $sort: { _id: 1 } },
        ]),

        // Daily revenue from foodOrderModel
        this.foodOrderModel.aggregate([
          { $match: completedOrderFilter },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              total: { $sum: '$total_amount' },
            },
          },
          { $sort: { _id: 1 } },
        ]),
      ]);

      // ✅ Merge total orders count
      const totalOrders = orderCount + foodOrderCount;

      // ✅ Merge recent orders & sort by createdAt
      const recentOrders = [...orderRecent, ...foodOrderRecent]
        .map((order: any) => {
          const isFoodOrder = !!order?.restaurant_id;

          return {
            ...(order.toObject?.() || order),
            order_type: isFoodOrder ? 'food order' : order?.order_type || 'N/A',
            customer: isFoodOrder
              ? order?.delivery_address?.name || 'N/A'
              : order?.customer_id?.name || 'N/A',
            distance: isFoodOrder
              ? order?.distance_from_customer || 'N/A'
              : order?.distance || 'N/A',
            payment_mode: isFoodOrder
              ? order?.payment_method_id || 'N/A'
              : order?.payment_mode || 'N/A',
          };
        })
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
        .slice(0, 1000);

      // ✅ Merge total revenue
      const totalRevenue =
        (orderRevenueAgg[0]?.total || 0) + (foodOrderRevenueAgg[0]?.total || 0);

      // ✅ Merge daily revenue for weekly_sales
      const dailyRevenueMap = new Map();
      const mergeDaily = (list) => {
        list.forEach((item) => {
          const current = dailyRevenueMap.get(item._id) || 0;
          dailyRevenueMap.set(item._id, current + item.total);
        });
      };
      mergeDaily(orderDailyRevenueAgg);
      mergeDaily(foodOrderDailyRevenueAgg);

      const weekly_sales = Array.from(dailyRevenueMap, ([date, total]) => ({
        name: date,
        sales: total,
      })).sort((a, b) => a.name.localeCompare(b.name));

      return {
        totalOrders, // ✅ now sum of both models
        totalPayments,
        totalCustomers,
        totalRiders,
        recentOrders,
        revenue: totalRevenue,
        weekly_sales,
      };
    } catch (error) {
      console.error('Dashboard Info Error:', error);
      throw new Error('Failed to fetch dashboard info');
    }
  }

  // async dashboardInfos(startDate?: string, endDate?: string) {
  //   try {
  //     // Base date filter
  //     const dateFilter =
  //       startDate && endDate
  //         ? {
  //             createdAt: {
  //               $gte: new Date(`${startDate}T00:00:00.000Z`),
  //               $lte: new Date(`${endDate}T23:59:59.999Z`),
  //             },
  //           }
  //         : {};

  //     // ✅ Additional filter for completed orders
  //     const completedOrderFilter = {
  //       ...dateFilter,
  //       status: 'completed',
  //     };

  //     const [
  //       totalOrders,
  //       totalPayments,
  //       totalCustomers,
  //       totalRiders,
  //       recentOrders,
  //       totalRevenueAgg,
  //       dailyRevenueAgg,
  //     ] = await Promise.all([
  //       // Total Orders (count all, not only completed)
  //       this.OrderModel.countDocuments(dateFilter),

  //       // Total Payments (only completed orders in foodOrderModel?)
  //       this.foodOrderModel.countDocuments(dateFilter),

  //       // Total Customers (no order status filter)
  //       this.CustomerModel.countDocuments(dateFilter),

  //       // Total Riders
  //       this.RiderModel.countDocuments({ is_profile_completed: true }),

  //       // Recent Orders (only completed ones)
  //       this.OrderModel.find(completedOrderFilter)
  //         .sort({ createdAt: -1 })
  //         .limit(20)
  //         .populate({
  //           path: 'customer_id',
  //           select: 'name',
  //         })
  //         .populate({
  //           path: 'rider_id',
  //           select: 'name',
  //         }),

  //       // ✅ Total revenue (only completed orders)
  //       this.OrderModel.aggregate([
  //         { $match: completedOrderFilter },
  //         { $group: { _id: null, total: { $sum: '$total_amount' } } },
  //       ]),

  //       // ✅ Daily revenue breakdown (only completed orders)
  //       this.OrderModel.aggregate([
  //         { $match: completedOrderFilter },
  //         {
  //           $group: {
  //             _id: {
  //               $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
  //             },
  //             total: { $sum: '$total_amount' },
  //           },
  //         },
  //         { $sort: { _id: 1 } },
  //       ]),
  //     ]);

  //     const totalRevenue = totalRevenueAgg[0]?.total || 0;

  //     const weekly_sales = dailyRevenueAgg.map((item) => ({
  //       name: item._id,
  //       sales: item.total,
  //     }));

  //     return {
  //       totalOrders,
  //       totalPayments,
  //       totalCustomers,
  //       totalRiders,
  //       recentOrders,
  //       revenue: totalRevenue,
  //       weekly_sales,
  //     };
  //   } catch (error) {
  //     console.error('Dashboard Info Error:', error);
  //     throw new Error('Failed to fetch dashboard info');
  //   }
  // }

  async createBanner(bannerDto: BannerDto): Promise<Banner> {
    const { image_urls, title, expireAt } = bannerDto;

    const newBanner = new this.BannerModel({
      image_urls,
      title,
      expireAt, // optional
    });

    return await newBanner.save();
  }

  // admin.service.ts
  async getBanners(): Promise<Banner[]> {
    try {
      const now = new Date();

      const banners = await this.BannerModel.find({
        $or: [
          { expireAt: { $gt: now } }, // not expired
          { expireAt: { $exists: false } }, // no expiry set
        ],
      })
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
