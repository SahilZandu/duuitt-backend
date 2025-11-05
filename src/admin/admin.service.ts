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
import { Role } from 'src/adminRolePermission/role/entities/role.entity';
import { Permission } from 'src/adminRolePermission/permission/entities/permission.entity';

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
    @InjectModel(Role.name) private readonly roleModel: Model<Role>,
    @InjectModel(Permission.name)
    private readonly permissionModel: Model<Permission>,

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
      // Get role name if role is provided
      let roleName = 'admin'; // default type
      if (createAdminDto.role) {
        const role = await this.roleModel.findById(createAdminDto.role);
        if (role) {
          roleName = role.name;
        }
      }

      let enc = await encryptPassword(createAdminDto.password);
      let admin = new this.adminModel({
        name: createAdminDto.name,
        email: createAdminDto.email,
        password: enc,
        phone: createAdminDto.phone,
        type: roleName, // Set type based on role name
        role: createAdminDto.role,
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
    let data = await this.adminModel
      .findOne({ email })
      .select('_id name email phone type role password createdAt updatedAt')
      .populate({
        path: 'role',
        select: 'name permissions',
        populate: {
          path: 'permissions',
          model: 'Permission',
          select: 'name _id type',
        },
      })
      .exec();

    console.log(data, ' this is the data');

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

    // Group permissions by type
    if (data.role && (data.role as any).permissions) {
      const groupedPermissions = (data.role as any).permissions.reduce(
        (acc, permission) => {
          if (!acc[permission.type]) {
            acc[permission.type] = [];
          }
          acc[permission.type].push(permission);
          return acc;
        },
        {},
      );

      (data.role as any).permissions = groupedPermissions;
    }

    return {
      ...user,
      adminData: {
        _id: data._id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        type: data.type,
        role: data.role,
        createdAt: (data as any).createdAt,
        updatedAt: (data as any).updatedAt,
      },
    };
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
        orderDailyCountAgg,
        foodOrderDailyCountAgg,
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

        // Daily order count from OrderModel
        this.OrderModel.aggregate([
          { $match: completedOrderFilter },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),

        // Daily order count from foodOrderModel
        this.foodOrderModel.aggregate([
          { $match: completedOrderFilter },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              count: { $sum: 1 },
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

      // ✅ Merge daily revenue and order counts for weekly_sales
      const dailyDataMap = new Map();

      // Merge daily revenue
      const mergeDailyRevenue = (list) => {
        list.forEach((item) => {
          const existing = dailyDataMap.get(item._id) || {
            sales: 0,
            orders: 0,
          };
          dailyDataMap.set(item._id, {
            ...existing,
            sales: existing.sales + item.total,
          });
        });
      };
      mergeDailyRevenue(orderDailyRevenueAgg);
      mergeDailyRevenue(foodOrderDailyRevenueAgg);

      // Merge daily order counts
      const mergeDailyCount = (list) => {
        list.forEach((item) => {
          const existing = dailyDataMap.get(item._id) || {
            sales: 0,
            orders: 0,
          };
          dailyDataMap.set(item._id, {
            ...existing,
            orders: existing.orders + item.count,
          });
        });
      };
      mergeDailyCount(orderDailyCountAgg);
      mergeDailyCount(foodOrderDailyCountAgg);

      const weekly_sales = Array.from(dailyDataMap, ([date, data]) => ({
        name: date,
        sales: data.sales,
        orders: data.orders,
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

  async createBanner(bannerDto: BannerDto): Promise<Banner> {
    const {
      image_urls,
      title,
      description,
      backgroundColor,
      backgroundColorText,
      expireAt,
      additional_details,
      image_size,
      status,
    } = bannerDto;

    const newBanner = new this.BannerModel({
      image_urls,
      title,
      description,
      backgroundColor,
      backgroundColorText,
      expireAt: expireAt || null,
      additional_details,
      image_size: image_size || { height: '100%', width: '22%' },
      status: status || 'active',
    });

    return await newBanner.save();
  }

  // admin.service.ts
  async getBanners(): Promise<Banner[]> {
    try {
      const banners = await this.BannerModel.find()
        .sort({ createdAt: -1 }) // 👈 latest data first
        .lean();

      return banners as unknown as Banner[];
    } catch (error) {
      throw new Error('Failed to fetch banners');
    }
  }

  async deleteBanner(id: string): Promise<boolean> {
    try {
      const result = await this.BannerModel.findByIdAndDelete(id);
      return !!result; // true if deleted, false if not found
    } catch (error) {
      //  console.error('Error in deleteBanner:', error);
      throw new Error('Failed to delete banner');
    }
  }

  async updateBanner(id: string, bannerDto: BannerDto): Promise<Banner> {
    const {
      image_urls,
      title,
      description,
      backgroundColor,
      backgroundColorText,
      expireAt,
      additional_details,
      image_size,
      status,
    } = bannerDto;

    const updatedBanner = await this.BannerModel.findByIdAndUpdate(
      id,
      {
        image_urls,
        title,
        description,
        backgroundColor,
        backgroundColorText,
        expireAt: expireAt || null,
        additional_details,
        image_size: image_size || { height: '100%', width: '22%' },
        status: status || 'active',
      },
      { new: true }, // Return the updated document
    );

    if (!updatedBanner) {
      throw new Error('Banner not found or update failed');
    }

    return updatedBanner;
  }

  // Helper method to get banner by ID (add this to your service)
  async getBannerById(id: string): Promise<any> {
    return await this.BannerModel.findById(id).lean();
  }

  async changeBannerStatus(id: string, status: string) {
    const updatedBanner = await this.BannerModel.findByIdAndUpdate(
      id,
      { status },
      { new: true },
    );

    if (!updatedBanner) {
      return null; // or return { success: false, message: 'Banner not found' }
    }

    return updatedBanner;
  }
  //   Admin  Role and Permission Management    Start Here

  async createAdminTeamMember(createAdminDto: CreateAdminDto, request) {
    // ✅ Check if email already exists
    const existing = await this.adminModel
      .findOne({ email: createAdminDto.email })
      .exec();
    if (existing) {
      return {
        statusCode: 400,
        status: 'failure',
        message: 'Email already exists',
      };
    }

    // Get role name if role is provided
    let roleName = 'admin'; // default type
    if (createAdminDto.role) {
      const role = await this.roleModel.findById(createAdminDto.role);
      if (role) {
        roleName = role.name;
      }
    }

    // Encrypt password
    const enc = await encryptPassword(createAdminDto.password);

    let admin = new this.adminModel({
      name: createAdminDto.name,
      email: createAdminDto.email,
      password: enc,
      phone: createAdminDto.phone,
      type: roleName, // Set type based on role name
      role: createAdminDto.role,
      isActive: createAdminDto.isActive ?? true,
    });

    admin = await admin.save();

    // Exclude password from response
    const { password, ...result } = admin.toObject();

    return {
      statusCode: 201,
      status: 'success',
      message: 'Admin team member created successfully',
      data: result,
    };
  }

  async UpdateAdminTeamMember(id: string, updateAdminDto: UpdateAdminDto) {
    // Find the admin team member by ID
    const admin = await this.adminModel.findById(id);
    if (!admin) {
      return {
        statusCode: 404,
        status: 'failure',
        message: 'Admin team member not found',
      };
    }

    // Check if email is being updated and if it already exists
    if (updateAdminDto.email) {
      const existing = await this.adminModel.findOne({
        email: updateAdminDto.email,
        _id: { $ne: id },
      });
      if (existing) {
        return {
          statusCode: 400,
          status: 'failure',
          message: 'Email already in use by another admin',
        };
      }
    }

    // Update fields dynamically (exclude password)
    Object.keys(updateAdminDto).forEach((key) => {
      if (key !== 'password') {
        admin[key] = updateAdminDto[key];
      }
    });

    // Update type based on role if role is being updated
    if (updateAdminDto.role) {
      const role = await this.roleModel.findById(updateAdminDto.role);
      if (role) {
        admin.type = role.name;
      }
    }

    // Save the updated admin
    await admin.save();

    return {
      statusCode: 200,
      status: 'success',
      message: 'Admin team member updated successfully',
      data: admin,
    };
  }

  async getAdminTeamMembers() {
    try {
      // Fetch admins, no need to filter role because null is fine
      const admins = await this.adminModel
        .find()
        .select('_id name email phone isActive type role createdAt updatedAt')
        .populate({
          path: 'role',
          select: '_id name permissions',
          populate: {
            path: 'permissions',
            model: 'Permission',
            select: 'name _id type',
          },
        })
        .lean();

      // Process admins and group permissions by type
      const adminsWithGroupedPermissions = admins.map((admin) => {
        // Assert that role is populated as a Role document
        const role = admin.role as any; // or define a Role interface for strong typing

        if (role && Array.isArray(role.permissions)) {
          const groupedPermissions = role.permissions.reduce(
            (acc, permission) => {
              if (!acc[permission.type]) acc[permission.type] = [];
              acc[permission.type].push(permission);
              return acc;
            },
            {} as Record<string, any[]>,
          );

          return {
            ...admin,
            role: {
              ...role,
              permissions: groupedPermissions,
            },
          };
        }

        return {
          ...admin,
          role: null,
        };
      });

      return {
        statusCode: 200,
        status: 'success',
        data: adminsWithGroupedPermissions,
      };
    } catch (error) {
      console.error('Get Admin Team Members Error:', error);
      return {
        statusCode: 500,
        status: 'failure',
        message: 'Something went wrong while fetching admin team members.',
      };
    }
  }

  async editAdminTeamMember(id: string) {
    try {
      const admin = await this.adminModel
        .findById(id)
        .select('_id name email phone type role createdAt updatedAt')
        .populate({
          path: 'role',
          select: 'name permissions',
          populate: {
            path: 'permissions',
            model: 'Permission',
            select: 'name _id type',
          },
        })
        .lean();

      if (!admin) {
        return {
          statusCode: 404,
          status: 'failure',
          message: 'Admin team member not found',
        };
      }

      // Group permissions by type
      if (admin.role && (admin.role as any).permissions) {
        const groupedPermissions = (admin.role as any).permissions.reduce(
          (acc, permission) => {
            if (!acc[permission.type]) {
              acc[permission.type] = [];
            }
            acc[permission.type].push(permission);
            return acc;
          },
          {},
        );

        (admin.role as any).permissions = groupedPermissions;
      }

      return {
        statusCode: 200,
        status: 'success',
        data: admin,
      };
    } catch (error) {
      console.error('Edit Admin Team Member Error:', error);
      return {
        statusCode: 500,
        status: 'failure',
        message: 'Something went wrong while fetching admin team member',
      };
    }
  }

  async deleteAdminTeamMember(id: string) {
    try {
      const admin = await this.adminModel.findById(id);
      if (!admin) {
        return {
          statusCode: 404,
          status: 'failure',
          message: 'Admin team member not found',
        };
      }
      await this.adminModel.findByIdAndDelete(id);
      return {
        statusCode: 200,
        status: 'success',
        message: 'Admin team member deleted successfully',
      };
    } catch (error) {
      console.error('Delete Admin Team Member Error:', error);
      return {
        statusCode: 500,
        status: 'failure',
        message: 'Something went wrong while deleting admin team member',
      };
    }
  }

  async changeAdminTeamMemberStatus(id: string) {
    try {
      const admin = await this.adminModel.findById(id);
      if (!admin) {
        return {
          statusCode: 404,
          status: 'failure',
          message: 'Admin team member not found',
        };
      }
      admin.isActive = !admin.isActive;
      await admin.save();
      const updatedAdmin = await this.adminModel.findById(id);
      return {
        statusCode: 200,
        status: 'success',
        message: `Admin team member ${
          admin.isActive ? 'activated' : 'deactivated'
        } successfully`,
        data: updatedAdmin,
      };
    } catch (error) {
      console.error('Change Admin Team Member Status Error:', error);
      return {
        statusCode: 500,
        status: 'failure',
        message: 'Something went wrong while changing status',
      };
    }
  }
}
