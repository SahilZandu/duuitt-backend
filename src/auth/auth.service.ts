// src/auth/customer-auth.service.ts
import {
  BadRequestException,
  Injectable,
  forwardRef,
  Inject,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { decryptPassword } from 'src/common/utilities/encrypting_&_decrypting_password';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Customer } from 'src/customer/schemas/customer.schema';
import { Rider } from 'src/riders/entities/rider.schema';
import { encryptToken } from 'src/common/utilities/encrypting_&_decrypting_token';
import { Vendor } from 'src/food/vendor/entities/vendor.schema';
import { Admin } from 'src/admin/entities/admin.entity';
import { Team } from 'src/food/vendor/entities/team.schema';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<Customer>,
    @InjectModel(Rider.name)
    private readonly riderModel: Model<Rider>,
    @InjectModel(Vendor.name)
    private readonly vendorModel: Model<Vendor>,
    @InjectModel(Admin.name)
    private readonly adminModel: Model<Admin>,
    @InjectModel(Team.name)
    private readonly teamModel: Model<Team>, // new added
  ) {}
  async validateCustomerByPhone(type: string, phone: number): Promise<any> {
    if (type === 'customer') {
      console.log(type, '=', type);
      const customer = await this.customerModel.findOne({ phone }).exec();

      // Check if the account is deactivated
      if (customer.isDeleted) {
        throw new BadRequestException(
          'Your account is deactive. Do you want to activate your account?',
        );
      }

      if (customer) {
        const { password, ...result } = customer;
        return customer;
      }
    } else if (type === 'rider') {
      const rider = await this.riderModel.findOne({ phone }).exec();

      // Check if the account is deactivated
      if (rider.is_deleted) {
        throw new BadRequestException(
          'Your account is deactive. Do you want to activate your account?',
        );
      }

      if (rider) {
        const { password, ...result } = rider;
        return rider;
      }
    } else if (type === 'vendor') {
      const vendor = await this.vendorModel.findOne({ phone }).exec();

      // Check if the account is deactivated
      if (vendor.is_deleted) {
        throw new BadRequestException(
          'Your account is deactive. Do you want to activate your account?',
        );
      }

      if (vendor) {
        const { password, ...result } = vendor;
        return vendor;
      }
    } else if (
      type === 'manager' ||
      type === 'accounts' ||
      type === 'cook' ||
      type === 'custom'
    ) {
      const teamMember = await this.teamModel
        .findOne({ phone, is_active: true })
        .populate('vendor_id');

      if (!teamMember) {
        throw new BadRequestException('Team member not found or inactive');
      }

      const { password, ...result } = teamMember;
      return teamMember;
    }
    return null;
  }

  async validateCustomerByEmail(
    type: string,
    email: string,
    password: string,
  ): Promise<any> {
    if (type === 'customer') {
      //const customer='';
      const customer = await this.customerModel.findOne({ email }).exec();
      // console.log("Customer :",customer);
      if (!customer) {
        throw new BadRequestException('Invalid email or password');
      }

      // Check if the account is deactivated
      if (customer.isDeleted) {
        throw new BadRequestException(
          'Your account is deactive. Do you want to activate your account?',
        );
      }

      if (
        customer &&
        (await this.validatePassword(customer.password, password))
      ) {
        // Returning the customer without the password
        const { password, ...result } = customer;
        return result;
      }
    } else if (type === 'rider') {
      const rider = await this.riderModel.findOne({ email }).exec();

      // Check if the account is deactivated
      if (rider.is_deleted) {
        throw new BadRequestException(
          'Your account is deactive. Do you want to activate your account?',
        );
      }

      if (rider && (await this.validatePassword(rider.password, password))) {
        // Returning the rider without the password
        const { password, ...result } = rider;
        return result;
      }
    }
    return null;
  }

  private async validatePassword(
    storedPassword: string,
    providedPassword: string,
  ): Promise<boolean> {
    const decryptedPassword: string = await decryptPassword(
      storedPassword,
      providedPassword,
    );
    return providedPassword === decryptedPassword;
  }

  async login(req: any) {
    try {
      if (req.body.type === 'customer') {
        const customer = req.user._doc ? req.user._doc : req.user;
        // console.log("req.user",req.user);
        // console.log("req.user._doc",req.user._doc ) //not getting
        // console.log("req.user",req.user ) //undefined
        console.log('customer', customer);

        const payload = {
          email: customer.email,
          phone: customer.phone,
          sub: customer._id.toString(),
          user_type: req.body.type,
        };
        console.log(payload);
        let token: string = this.jwtService.sign(payload, {
          secret: process.env.JWT_SECRET || '1234',
        });
        token = encryptToken(token);

        let output = await this.customerModel.updateOne(
          {
            [customer.phone ? 'phone' : 'email']:
              customer.phone || customer.email,
          },
          { lastLogin: new Date(), geo_location: req.body.geo_location },
        );
        req.user.token = token;
        console.log('token :', req.user.token);

        req.user_type = payload.user_type;
        return customer;
      } else if (req.body.type === 'rider') {
        const rider = req.user._doc ? req.user._doc : req.user;
        const payload = {
          email: rider.email,
          phone: rider.phone,
          sub: rider._id.toString(),
          id: rider._id.toString(),
          user_type: req.body.type,
        };
        let token: string = this.jwtService.sign(payload, {
          secret: process.env.JWT_SECRET || '1234',
        });
        token = encryptToken(token);
        const up = await this.riderModel.updateOne(
          {
            [rider.phone ? 'phone' : 'email']: rider.phone || rider.email,
          },
          { lastLogin: new Date(), geo_location: req.body.geo_location },
        );
        req.user.token = token;
        req.user_type = payload.user_type;
        return rider;
      } else if (req.body.type === 'vendor') {
        const rider = req.user._doc ? req.user._doc : req.user;
        const payload = {
          email: rider.email,
          phone: rider.phone,
          sub: rider._id.toString(),
          id: rider._id.toString(),
          user_type: req.body.type,
          restaurant_id: req.body.restaurant_id,
        };
        let token: string = this.jwtService.sign(payload, {
          secret: process.env.JWT_SECRET || '1234',
        });
        token = encryptToken(token);
        let up = await this.vendorModel.updateOne(
          {
            [rider.phone ? 'phone' : 'email']: rider.phone || rider.email,
          },
          { lastLogin: new Date(), geo_location: req.body.geo_location },
        );
        req.user.token = token;
        req.user_type = payload.user_type;
        return rider;
      } else if (
        req.body.type === 'manager' ||
        req.body.type === 'accounts' ||
        req.body.type === 'cook' ||
        req.body.type === 'custom'
      ) {
        const teamMember = req.user._doc ? req.user._doc : req.user;
        const payload = {
          email: teamMember.email,
          phone: teamMember.phone,
          sub: teamMember._id.toString(),
          id: teamMember._id.toString(),
          user_type: req.body.type,
          vendor_id: teamMember.vendor_id?._id?.toString() || null,
        };

        let token: string = this.jwtService.sign(payload, {
          secret: process.env.JWT_SECRET || '1234',
        });

        token = encryptToken(token);

        await this.teamModel.updateOne(
          {
            [teamMember.phone ? 'phone' : 'email']:
              teamMember.phone || teamMember.email,
          },
          { lastLogin: new Date(), geo_location: req.body.geo_location },
        );

        req.user.token = token;
        req.user_type = payload.user_type;
        return teamMember;
      } else if (req.body.type == 'admin') {
        const admin = req.user._doc ? req.user._doc : req.user;
        const payload = {
          email: admin.email,
          phone: admin.phone,
          sub: admin._id.toString(),
          id: admin._id.toString(),
          user_type: req.body.type,
        };
        let token: string = this.jwtService.sign(payload, {
          secret: process.env.JWT_SECRET || '1234',
        });
        token = encryptToken(token);
        let up = await this.adminModel.updateOne(
          {
            email: admin.email,
          },
          { lastLogin: new Date(), geo_location: req.body.geo_location },
        );
        req.user.token = token;
        req.user_type = payload.user_type;
        return admin;
      }
    } catch (error) {
      console.log('myerror ', error);
      return {
        statusCode: 500,
        data: error,
        status: 'faliure',
        message: error,
      };
    }
  }
}
