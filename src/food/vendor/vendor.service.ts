import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { UpdateVendorDto } from './dto/update-vendor.dto';
import { Vendor } from './entities/vendor.schema';
import mongoose, { Model } from 'mongoose';
import { EmailService } from 'src/common/utilities/send_emails';
import { AuthService } from '../../auth/auth.service';
import { Restaurant } from '../restaurant/entities/restaurant.entity';
import {
  decryptPassword,
  encryptPassword,
} from 'src/common/utilities/encrypting_&_decrypting_password';
import { DefaultRestaurantDto } from '../restaurant/dto/default-restaurant.dto';
import { instanceToPlain } from 'class-transformer';
import {
  getObjectId,
  transformSpecifiedTimings,
  vendorWithRestaurant,
} from 'src/common/utilities/500';
import { MenuGroup } from '../menu-group/entities/menu-group.entity';
import { Team } from './entities/team.schema';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class VendorService {
  constructor(
    @InjectModel(Vendor.name)
    private readonly vendorModel: Model<Vendor>,
    @InjectModel(MenuGroup.name)
    private readonly menuGroupModel: Model<MenuGroup>,
    private readonly emailService: EmailService,
    private readonly authService: AuthService,
    @InjectModel(Restaurant.name)
    private readonly restaurantModel: Model<Restaurant>,
    @InjectModel(Team.name)
    private readonly teamModel: Model<Team>,
  ) {}
  async create(createVendorDto: CreateVendorDto) {
    let existingVendor: Vendor | null;

    if (createVendorDto.phone) {
      existingVendor = await this.vendorModel
        .findOne({ phone: createVendorDto.phone, is_active: true })
        .exec();
    } else if (createVendorDto.email) {
      if (!createVendorDto.password) {
        return 'NO_PASSWORD';
      }
      existingVendor = await this.vendorModel
        .findOne({ email: createVendorDto.email, is_active: true })
        .exec();
    }

    // if (!existingVendor) {
    //   return 'NOT_FOUND';
    // } else {
    //   const { email, phone } = createVendorDto;
    //   const otp = await this.sendOtp(phone, email);
    //   return otp;
    // }

    if (!existingVendor) {
      return 'NOT_FOUND';
    }

    // ✅ Check if vendor is marked as deleted
    if (existingVendor.is_deleted === true) {
      return 'DELETED_VENDOR';
    }

    const { email, phone } = createVendorDto;
    const otp = await this.sendOtp(phone, email);
    return otp;
  }
  async sendOtp(phone?: number, email?: string) {
    let vendor: Vendor | null;
    let otp: number;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // OTP valid for 15 minutes
    if (phone) {
      vendor = await this.findOneByPhone(phone);
    } else if (email) {
      vendor = await this.findOneByEmail(email);
    }
    if (vendor) {
      // otp = generateNumericOtp(4);
      otp = 1234;
      if (phone) {
        vendor.otp = otp;
        vendor.otp_expires_at = expiresAt;
        await vendor.save();
        return { otp };
      } else if (email) {
        vendor.otp = otp;
        vendor.otp_expires_at = expiresAt;
        await vendor.save();
        await this.emailService.sendEmail(
          email,
          'Your OTP Code',
          `Your OTP code is ${otp}. It is valid for 15 minutes.`,
        );
        vendor.otp = otp;
        vendor.otp_expires_at = expiresAt;
        await vendor.save();
        return otp;
      }
    } else {
      return false;
    }
  }
  async verifyOtp(request: any, phone?: number, email?: string, otp?: number) {
    let vendor: Vendor | null;
    if (phone) {
      vendor = await this.findOneByPhone(phone);
    } else if (email) {
      vendor = await this.findOneByEmail(email);
    }
    if (!vendor) {
      return 'NOT_EXIST';
      ``;
    }
    if (vendor.otp == otp && Date.now() > vendor.otp_expires_at.getTime()) {
      vendor.otp = null;
      vendor.otp_expires_at = null;
      vendor.no_of_tries = 0;
      await vendor.save();
      return 'OTP_EXPIRED';
    }
    if (vendor.otp !== otp) {
      vendor.no_of_tries += 1;
      if (vendor.no_of_tries >= 3) {
        vendor.otp = null;
        vendor.otp_expires_at = null;
        vendor.no_of_tries = 0;
        await vendor.save();
        return 'LIMIT_REACHED';
      } else {
        await vendor.save();
        return 'INVALID_OTP';
      }
    }
    if (vendor.otp == otp) {
      vendor.otp = null;
      vendor.otp_expires_at = null;
      vendor.no_of_tries = 0;
      await vendor.save();
      if (request.body.api_type == 'update_password') {
        return 'OTP_VERIFIED';
      }
      let req = { user: vendor, body: { type: 'vendor' } };
      request.user = vendor;
      request.body.type = 'vendor';
      const restaurant = await this.restaurantModel.findOne({
        vendor_id: new mongoose.Types.ObjectId(vendor._id.toString()),
      });
      //console.log("restaurant",restaurant);
      if (restaurant) {
        request.body.restaurant_id = restaurant._id.toString();
      } else {
        request.body.restaurant_id = null;
      }

      let user = await this.authService.login(request);

      user.access_token = request.user.token;
      user.restaurant = restaurant;
      return transformSpecifiedTimings(user);
    }

    return 'faliure';
    //let token=await this.authService.login(request);
    //return { _id: vendor._id, phone: vendor.phone, email: vendor.email, access_token:token };
  }
  async findOneByPhone(phone: number): Promise<Vendor | null> {
    return await this.vendorModel.findOne({ phone, is_deleted: false }).exec();
  }
  async findOneByEmail(email: string): Promise<Vendor | null> {
    return this.vendorModel.findOne({ email, is_deleted: false }).exec();
  }
  async forgetPassword({ email }) {
    let data = await this.findOneByEmail(email);
    if (data) {
      const otp = await this.sendOtp(null, email);
      return { otp };
    } else {
      return false;
    }
  }
  async updatePassword(newPassword, confirmPassword, email, otp, request) {
    request.body.api_type = 'update_password';

    let customer = await this.findOneByEmail(email);
    if (!customer) {
      return 'NOT_EXIST';
    } else {
      let decryptedPassword = await decryptPassword(
        customer.password,
        newPassword,
      );
      if (decryptedPassword == newPassword) {
        return 'OLD_PASSWORD';
      }
      let encPassword = await encryptPassword(newPassword);
      if (encPassword) {
        customer.password = encPassword;
        await customer.save();
        return 'PASSWORD_UPDATED';
      }
    }
  }
  async findAll() {
    return await this.vendorModel.aggregate([
      {
        $lookup: {
          from: 'restaurants',
          localField: '_id',
          foreignField: 'vendor_id',
          as: 'restaurant',
        },
      },
    ]);
  }
  async findOne(vendor_id) {
    return await vendorWithRestaurant(this.vendorModel, vendor_id);
  }

  async remove(vendor_id) {
    return await this.vendorModel
      .deleteOne({ _id: new mongoose.Types.ObjectId(vendor_id) })
      .exec();
  }
  async updateProfile(vendorProfileDto, customer_id, user_type) {
    let user = await this.vendorModel.findOne({
      $and: [
        { email: { $ne: null } }, // Exclude null
        { email: { $ne: '' } }, // Exclude empty string
        { email: vendorProfileDto.email }, // Match the given email
      ],
      _id: { $ne: customer_id },
    });
    if (user) {
      return 'EMAIL_EXIST';
    }
    user = await this.vendorModel.findOne({
      $and: [
        { phone: { $ne: null } }, // Exclude null
        { phone: { $ne: '' } }, // Exclude empty string
        { phone: vendorProfileDto.phone }, // Match the given phone
      ],
      _id: { $ne: customer_id },
    });
    if (user) {
      return 'PHONE_EXIST';
    }
    return await this.vendorModel.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(customer_id) },
      { $set: vendorProfileDto },
      { new: true },
    );
  }

  async addProfile(vendorProfileDto) {
    let data = await this.vendorModel
      .findOne({
        $or: [
          { email: vendorProfileDto.email },
          { phone: vendorProfileDto.phone },
        ],
      })
      .exec();
    if (data) {
      let d = await this.vendorModel.findOneAndUpdate(
        {
          $and: [
            { email: vendorProfileDto.email, phone: vendorProfileDto.phone },
          ],
        },
        {
          name: vendorProfileDto.name,
          date_of_birth: vendorProfileDto.date_of_birth,
          gender: vendorProfileDto.gender,
          is_active: vendorProfileDto.is_active,
          //restaurant_name:vendorProfileDto.restaurant_name
        },
        { new: true },
      );
      if (d) {
        await this.restaurantModel.findOneAndUpdate(
          {
            vendor_id: d._id,
          },
          {
            $set: {
              name: vendorProfileDto.restaurant_name,
            },
          },
          {
            new: true,
          },
        );
        return await vendorWithRestaurant(this.vendorModel, d._id);
        //return d;
      } else {
        return 'ALREADY_EXIST';
      }
    } else {
      let pas: any = '';
      if (vendorProfileDto.password) {
        pas = await encryptPassword(vendorProfileDto.password);
      } else {
        pas = await encryptPassword('password');
      }
      vendorProfileDto.password = pas;

      let data1 = new this.vendorModel({ ...vendorProfileDto });
      data1 = await data1.save();
      let restaurant = new DefaultRestaurantDto();
      let plain = instanceToPlain(restaurant);
      plain.name = vendorProfileDto.restaurant_name;
      plain.vendor_id = new mongoose.Types.ObjectId(data1._id.toString());
      let res: any = new this.restaurantModel(plain);
      res = await res.save();
      let mg: any = new this.menuGroupModel({
        name: 'Complete your meal',
        restaurant_id: getObjectId(res._id.toString()),
        status: true,
      });
      await mg.save();
      return data1;
    }
  }
  async updateStatus(body) {
    return await this.vendorModel.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(body.vendor_id),
      },
      {
        is_active: body.status,
      },
      { new: true },
    );
  }

  async update(body) {
    return await this.vendorModel.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(body.vendor_id),
      },
      {
        $set: { ...body },
      },
      { new: true },
    );
  }
  async changePassword(
    oldPassword: string,
    newPassword: string,
    confirmPassword: string,
    vendor_id?: string,
  ) {
    let customer: Vendor | null;
    let decryptedPassword: string;
    let encryptedPassword: string;
    let password_updated: string;

    customer = await this.vendorModel.findOne({ _id: getObjectId(vendor_id) });
    if (!customer) {
      return 'NOT_EXIST';
    }
    decryptedPassword = await decryptPassword(customer.password, newPassword);

    if (decryptedPassword == newPassword) {
      return 'OLD_PASSWORD';
    } else {
      encryptedPassword = await encryptPassword(newPassword);
      customer.password = encryptedPassword;
      let output = await customer.save();
      if (output) {
        return 'PASSWORD_UPDATED';
      } else {
        return 'FALIURE';
      }
    }
  }

  // async manageProfile(body: any, userId: string) {
  //   const userObjectId = getObjectId(userId);

  //   // Check in Vendor table
  //   const vendor = await this.vendorModel.findById(userObjectId);
  //   if (vendor) {
  //     const existingVendor = await this.vendorModel.findOne({
  //       _id: { $ne: userObjectId },
  //       $or: [{ email: body.email }, { phone: body.phone }],
  //     });
  //     if (existingVendor) return 'ALREADY_EXIST';

  //     // ✅ Delete old image if new one provided
  //     if (
  //       body.profile_pic &&
  //       vendor.profile_pic &&
  //       vendor.profile_pic !== body.profile_pic
  //     ) {
  //       const oldPath = path.join('public/uploads', vendor.profile_pic);
  //       if (fs.existsSync(oldPath)) {
  //         fs.unlinkSync(oldPath);
  //       }
  //     }

  //     await this.vendorModel.findByIdAndUpdate(userObjectId, {
  //       email: body.email,
  //       phone: body.phone,
  //       name: body.name,
  //       gender: body.gender,
  //       date_of_birth: body.date_of_birth,
  //       profile_pic: body.profile_pic ?? vendor.profile_pic,
  //     });

  //     return await this.vendorModel.findById(userObjectId);
  //   }

  //   // Check in Team Members
  //   const teamMember = await this.teamModel.findById(userObjectId);
  //   if (teamMember) {
  //     const existingTeam = await this.teamModel.findOne({
  //       _id: { $ne: userObjectId },
  //       $or: [{ email: body.email }, { phone: body.phone }],
  //     });
  //     if (existingTeam) return 'ALREADY_EXIST';

  //     // ✅ Delete old image if new one provided
  //     if (
  //       body.profile_pic &&
  //       teamMember.profile_pic &&
  //       teamMember.profile_pic !== body.profile_pic
  //     ) {
  //       const oldPath = path.join('public/uploads', teamMember.profile_pic);
  //       if (fs.existsSync(oldPath)) {
  //         fs.unlinkSync(oldPath);
  //       }
  //     }

  //     await this.teamModel.findByIdAndUpdate(userObjectId, {
  //       email: body.email,
  //       phone: body.phone,
  //       first_name: body.first_name,
  //       last_name: body.last_name,
  //       gender: body.gender,
  //       date_of_birth: body.date_of_birth,
  //       profile_pic: body.profile_pic ?? teamMember.profile_pic,
  //     });

  //     return await this.teamModel.findById(userObjectId);
  //   }

  //   return null;
  // }
  async manageProfile(body: any, userId: string) {
    const userObjectId = getObjectId(userId);

    // Check in Vendor table
    const vendor = await this.vendorModel.findById(userObjectId);
    if (vendor) {
      const existingVendor = await this.vendorModel.findOne({
        _id: { $ne: userObjectId },
        $or: [{ email: body.email }, { phone: body.phone }],
      });
      if (existingVendor) return 'ALREADY_EXIST';

      if (
        body.profile_pic &&
        vendor.profile_pic &&
        vendor.profile_pic !== body.profile_pic
      ) {
        const oldPath = path.join('public/uploads', vendor.profile_pic);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      await this.vendorModel.findByIdAndUpdate(userObjectId, {
        email: body.email,
        phone: body.phone,
        name: body.name,
        gender: body.gender,
        date_of_birth: body.date_of_birth,
        profile_pic: body.profile_pic ?? vendor.profile_pic,
      });

      // Aggregate vendor + restaurant (where restaurant.vendor_id = vendor._id)
      const freshData = await this.vendorModel.aggregate([
        { $match: { _id: userObjectId } },
        {
          $lookup: {
            from: 'restaurants',
            localField: '_id',
            foreignField: 'vendor_id',
            as: 'restaurant',
          },
        },
        { $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true } },
      ]);

      return freshData.length > 0 ? freshData[0] : null;
    }

    // Check in Team Members
    const teamMember = await this.teamModel.findById(userObjectId);
    if (teamMember) {
      const existingTeam = await this.teamModel.findOne({
        _id: { $ne: userObjectId },
        $or: [{ email: body.email }, { phone: body.phone }],
      });
      if (existingTeam) return 'ALREADY_EXIST';

      if (
        body.profile_pic &&
        teamMember.profile_pic &&
        teamMember.profile_pic !== body.profile_pic
      ) {
        const oldPath = path.join('public/uploads', teamMember.profile_pic);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      await this.teamModel.findByIdAndUpdate(userObjectId, {
        email: body.email,
        phone: body.phone,
        first_name: body.first_name,
        last_name: body.last_name,
        gender: body.gender,
        date_of_birth: body.date_of_birth,
        profile_pic: body.profile_pic ?? teamMember.profile_pic,
      });

      // Aggregate team member + restaurant (where restaurant._id = teamMember.restaurant_id)
      const freshTeamData = await this.teamModel.aggregate([
        { $match: { _id: userObjectId } },
        {
          $lookup: {
            from: 'restaurants',
            localField: 'restaurant_id',
            foreignField: '_id',
            as: 'restaurant',
          },
        },
        { $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true } },
      ]);

      return freshTeamData.length > 0 ? freshTeamData[0] : null;
    }

    return null;
  }
}
