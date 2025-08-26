import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { UpdateVendorDto } from './dto/update-vendor.dto';
import { Vendor } from './entities/vendor.schema';
import mongoose, { Model, Types } from 'mongoose';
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
import { lastValueFrom } from 'rxjs';
import { HttpService } from '@nestjs/axios';
import { VendorProfileDto } from './dto/vendor-profile.dto';
import { App } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import {
  DeviceToken,
  DeviceTokenDocument,
} from './entities/device-token.schema';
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
    // ✅ Add this line:
    private readonly httpService: HttpService,
    @Inject('FIREBASE_VENDOR')
    private readonly firebaseVendorApp: App,
    @Inject('FIREBASE_VENDOR') private readonly firebaseVendor,
    @InjectModel(DeviceToken.name)
    private deviceTokenModel: Model<DeviceTokenDocument>,
  ) {}

  async verifyFirebaseConnection(vendorId: string): Promise<{
    statusCode: number;
    status: string;
    message: string;
    data: any;
  }> {
    try {
      const vendor = await this.vendorModel.findById(vendorId);
      if (!vendor || !vendor.fcm_token) {
        throw new Error('Not found for this vendor');
      }

      const token = vendor.fcm_token;
      const messaging = getMessaging(this.firebaseVendorApp);
      const appName = this.firebaseVendorApp.name;

      const message = {
        token,
        notification: {
          title: 'Hello Sam',
          body: 'I am Vicky and I have integrated the messaging service for Vendor.',
        },
      };

      // const response = await messaging.send(message);
      const response = await this.firebaseVendor.messaging().send(message);

      return {
        statusCode: 200,
        status: 'success',
        message: `✅ Firebase Vendor App (${appName}) is initialized and message sent successfully.`,
        data: {
          appName,
          messageId: response,
          sentToToken: token,
          notification: message.notification,
        },
      };
    } catch (error) {
      console.error('❌ Firebase Vendor App error:', error);
      throw new Error(
        `Firebase Vendor Messaging failed: ${error.message || 'Unknown error'}`,
      );
    }
  }

  async create(createVendorDto: CreateVendorDto) {
    let existingVendor: Vendor | null = null;
    let existingTeamMember: any = null;
    const { phone, email, password } = createVendorDto;

    // Check if user is a vendor
    if (phone) {
      existingVendor = await this.vendorModel.findOne({
        phone,
        is_active: true,
      });
    } else if (email) {
      if (!password) return 'NO_PASSWORD';
      existingVendor = await this.vendorModel.findOne({
        email,
        is_active: true,
      });
    }

    // Check if user is a team member
    if (!existingVendor) {
      if (phone) {
        existingTeamMember = await this.teamModel
          .findOne({ phone, is_active: true })
          .populate({
            path: 'vendor_id',
            match: {
              is_kyc_completed: true,
              is_deleted: false,
              is_active: true,
            },
          });
      } else if (email) {
        existingTeamMember = await this.teamModel
          .findOne({ email, is_active: true })
          .populate({
            path: 'vendor_id',
            match: {
              is_kyc_completed: true,
              is_deleted: false,
              is_active: true,
            },
          });
      }

      // Check if team member exists but vendor is invalid (filtered out)
      if (existingTeamMember && !existingTeamMember.vendor_id) {
        console.log('Vendor linked to team member is invalid');
        return 'VENDOR_INVALID';
      }
    }

    // Vendor case
    if (existingVendor) {
      if (existingVendor.is_deleted) return 'DELETED_VENDOR';
      if (existingVendor.is_blocked) return 'BLOCKED_VENDOR';
      if (existingVendor.is_suspended) return 'SUSPENDED_VENDOR';

      const otpResponse = await this.sendOtp(phone, email);
      return {
        role: 'vendor',
        otp:
          otpResponse && typeof otpResponse === 'object' && 'otp' in otpResponse
            ? otpResponse.otp
            : otpResponse,
        // vendor_id: existingVendor._id,
      };
    }
    // console.log('Existing team member:', existingTeamMember['roles']['name']);
    // Team member case
    if (existingTeamMember) {
      const linkedVendor = await this.vendorModel.findById(
        existingTeamMember.vendor_id,
      );

      if (!linkedVendor) return 'VENDOR_NOT_FOUND';
      if (linkedVendor.is_deleted) return 'DELETED_VENDOR';
      if (linkedVendor.is_blocked) return 'BLOCKED_VENDOR';
      if (linkedVendor.is_suspended) return 'SUSPENDED_VENDOR';

      const otpResponse = await this.sendOtp(phone, email);
      return {
        role: existingTeamMember['roles']['name'],
        otp:
          otpResponse && typeof otpResponse === 'object' && 'otp' in otpResponse
            ? otpResponse.otp
            : otpResponse,
        // vendor_id: existingTeamMember.vendor_id?._id,
        // team_member_id: existingTeamMember._id,
        // permissions: existingTeamMember.permissions || [],
      };
    }

    return 'NOT_FOUND';
  }

  async registerVendor(vendorProfileDto: VendorProfileDto) {
    const { phone, email, date_of_founding, restaurant_name } =
      vendorProfileDto;

    // ✅ Check if vendor already exists
    const existingVendor = await this.vendorModel.findOne({
      $or: [{ phone }, { email }],
      is_active: true,
    });

    if (existingVendor) {
      throw new Error('VENDOR_EXISTS');
    }

    // ✅ Encrypt password
    let password = vendorProfileDto.password
      ? await encryptPassword(vendorProfileDto.password)
      : await encryptPassword('password');

    // ✅ Force is_active to true
    vendorProfileDto.is_active = true;

    // ✅ Create vendor
    let newVendor = new this.vendorModel({
      ...vendorProfileDto,
      password,
    });
    newVendor = await newVendor.save();

    // ✅ Prepare restaurant DTO and override fields
    const restaurantDto = new DefaultRestaurantDto();
    const restaurantData = instanceToPlain(restaurantDto);

    restaurantData.name = restaurant_name;
    restaurantData.vendor_id = new mongoose.Types.ObjectId(
      newVendor._id.toString(),
    );

    // ✅ Inject date_of_founding if present
    if (date_of_founding) {
      restaurantData.date_of_founding = date_of_founding;
    }

    // ✅ Start: Add address and location
    restaurantData.address = vendorProfileDto.address;

    restaurantData.location = {
      type: 'Point',
      coordinates: vendorProfileDto.location?.coordinates, // [lng, lat]
    };
    // ✅ End: Add address and location

    // ✅ Save restaurant
    let newRestaurant = new this.restaurantModel(restaurantData);
    newRestaurant = await newRestaurant.save();

    // ✅ Create default menu group
    const defaultMenuGroup = new this.menuGroupModel({
      name: 'Complete your meal',
      restaurant_id: getObjectId(newRestaurant._id.toString()),
      status: true,
    });
    await defaultMenuGroup.save();

    // ✅ Send Email for New Account Creation
    try {
      const emailSubject =
        'Your Vendor Account has been Created Successfully - Duuit';
      const emailHtmlMessage = `
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8" />
                  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <title>Vendor Account Created - Duuit</title>
                </head>
                <body style="margin: 0; padding: 0; background-color: #f8f9fa; font-family: Arial, sans-serif;">

                  <div style="max-width: 600px; margin: auto; padding: 20px;">
                    
                    <!-- Header -->
                    // <div style="text-align: center; padding: 20px 0;">
                    //   <!-- Replace with your actual logo URL -->
                    //   <img src="https://duuitt-admin.hsdevbox.com/assets/logo-CTirNmKS.png" alt="Duuit Logo" style="max-width: 150px;" />
                    // </div>

                    <!-- Card -->
                    <div style="background-color: #ffffff; padding: 25px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
                      
                      <h2 style="color: #28a745; text-align: center; margin-bottom: 20px;">
                        Welcome to Duuit!
                      </h2>
                      
                      <p style="font-size: 16px; color: #333;">
                        Hi <strong>${newVendor.name}</strong>,
                      </p>
                      
                      <p style="font-size: 15px; color: #555;">
                        We’re excited to let you know that your vendor account has been 
                        <strong style="color: #28a745;">successfully created</strong> on Duuit.
                      </p>
                      
                      <p style="font-size: 15px; color: #555;">
                        You can now manage your restaurant, track orders, and grow your business with us.
                      </p>

                      <!-- Button -->
                      <div style="text-align: center; margin: 30px 0;">
                        <a href="https://duuitt-vendor-frontend.vercel.app/" 
                          style="background-color: #28a745; color: white; padding: 14px 28px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 16px; display: inline-block;">
                          Login to Vendor Portal
                        </a>
                      </div>

                      <p style="font-size: 14px; color: #777;">
                        If you did not request this account, please contact our support team immediately.
                      </p>
                      
                      <p style="margin-top: 25px; font-size: 15px; color: #555;">
                        Best regards,<br/>
                        <strong>The Duuit Team</strong>
                      </p>

                    </div>

                    <!-- Footer -->
                    <div style="text-align: center; font-size: 12px; color: #888; margin-top: 20px;">
                      © ${new Date().getFullYear()} Duuit. All rights reserved.
                    </div>

                  </div>

                </body>
                </html>
                `;

      await this.emailService.sendMailToUser({
        to: newVendor.email,
        subject: emailSubject,
        body: emailHtmlMessage,
        isHtml: true,
      });
    } catch (err) {
      console.error('Failed to send account creation email:', err);
    }

    // ✅ Send OTP
    const otpResponse = await this.sendOtp(phone, email);

    // ✅ Return vendor with restaurant info
    const vendorWithRest = await vendorWithRestaurant(
      this.vendorModel,
      newVendor._id,
    );

    return {
      role: 'vendor',
      otp:
        otpResponse && typeof otpResponse === 'object' && 'otp' in otpResponse
          ? otpResponse.otp
          : otpResponse,
      data: vendorWithRest,
    };
  }

  async sendOtp(phone?: number, email?: string) {
    let vendor: Vendor | null = null;
    let teamMember: any = null;
    let otp: number = 1234; // static or generate here
    // const otp: number = Math.floor(1000 + Math.random() * 9000);

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    if (phone) {
      vendor = await this.findOneByPhone(phone);
      if (!vendor) {
        teamMember = await this.teamModel.findOne({ phone });
      }
      //  const smsRes = await this.sendSmsOtp(otp, phone, 'FL-OTP-Set-password');
    } else if (email) {
      vendor = await this.findOneByEmail(email);
      if (!vendor) {
        teamMember = await this.teamModel.findOne({ email });
      }
    }

    if (vendor) {
      vendor.otp = otp;
      vendor.otp_expires_at = expiresAt;
      await vendor.save();
      return { otp };
    } else if (teamMember) {
      teamMember.otp = otp;
      teamMember.otp_expires_at = expiresAt;
      await teamMember.save();

      if (email) {
        await this.emailService.sendEmail(
          email,
          'Your OTP Code',
          `Your OTP code is ${otp}. It is valid for 15 minutes.`,
        );
      }

      return { otp };
    }

    return false;
  }

  async sendSmsOtp(otp: number, mobile: number, otp_type: string) {
    try {
      const key = process.env.SMS_API_KEY;
      const mob = `+91${mobile}`;
      const url = `https://2factor.in/API/V1/${key}/SMS/${mob}/${otp}/${otp_type}`;

      const response = await lastValueFrom(
        this.httpService.get<any>(url), // 👈 cast to `any`
      );

      return response.data;
    } catch (error) {
      console.error('SMS OTP send error:', error.message);
    }
  }

  // async verifyOtp(request: any, phone?: number, email?: string, otp?: number) {
  //   let vendor: Vendor | null;
  //   if (phone) {
  //     vendor = await this.findOneByPhone(phone);
  //   } else if (email) {
  //     vendor = await this.findOneByEmail(email);
  //   }
  //   if (!vendor) {
  //     return 'NOT_EXIST';
  //     ``;
  //   }
  //   if (vendor.otp == otp && Date.now() > vendor.otp_expires_at.getTime()) {
  //     vendor.otp = null;
  //     vendor.otp_expires_at = null;
  //     vendor.no_of_tries = 0;
  //     await vendor.save();
  //     return 'OTP_EXPIRED';
  //   }
  //   if (vendor.otp !== otp) {
  //     vendor.no_of_tries += 1;
  //     if (vendor.no_of_tries >= 3) {
  //       vendor.otp = null;
  //       vendor.otp_expires_at = null;
  //       vendor.no_of_tries = 0;
  //       await vendor.save();
  //       return 'LIMIT_REACHED';
  //     } else {
  //       await vendor.save();
  //       return 'INVALID_OTP';
  //     }
  //   }
  //   if (vendor.otp == otp) {
  //     vendor.otp = null;
  //     vendor.otp_expires_at = null;
  //     vendor.no_of_tries = 0;
  //     await vendor.save();
  //     if (request.body.api_type == 'update_password') {
  //       return 'OTP_VERIFIED';
  //     }
  //     let req = { user: vendor, body: { type: 'vendor' } };
  //     request.user = vendor;
  //     request.body.type = 'vendor';
  //     const restaurant = await this.restaurantModel.findOne({
  //       vendor_id: new mongoose.Types.ObjectId(vendor._id.toString()),
  //     });
  //     //console.log("restaurant",restaurant);
  //     if (restaurant) {
  //       request.body.restaurant_id = restaurant._id.toString();
  //     } else {
  //       request.body.restaurant_id = null;
  //     }

  //     let user = await this.authService.login(request);

  //     user.access_token = request.user.token;
  //     user.restaurant = restaurant;
  //     return transformSpecifiedTimings(user);
  //   }

  //   return 'faliure';
  //   //let token=await this.authService.login(request);
  //   //return { _id: vendor._id, phone: vendor.phone, email: vendor.email, access_token:token };
  // }

  // async verifyOtp(request: any, phone?: number, email?: string, otp?: number) {
  //   let user: any = null;
  //   let role: 'vendor' | 'team-member' = 'vendor';

  //   console.log('Verifying OTP for:', { phone, email, otp });

  //   // STEP 1: Check Vendor
  //   if (phone) {
  //     user = await this.findOneByPhone(phone);
  //     console.log('Vendor found by phone:', user);
  //   } else if (email) {
  //     user = await this.findOneByEmail(email);
  //     console.log('Vendor found by email:', user);
  //   }

  //   // STEP 2: If vendor not found, check Team Member
  //   if (!user) {
  //     if (phone) {
  //       user = await this.teamModel
  //         .findOne({ phone, is_active: true })
  //         .populate('vendor_id');
  //       console.log('Team member found by phone:', user);
  //     } else if (email) {
  //       user = await this.teamModel
  //         .findOne({ email, is_active: true })
  //         .populate('vendor_id');
  //       console.log('Team member found by email:', user);
  //     }

  //     if (user) role = 'team-member';
  //   }

  //   // STEP 3: If no user found
  //   if (!user) {
  //     console.log('No user found');
  //     return 'NOT_EXIST';
  //   }

  //   console.log('User OTP details:', {
  //     storedOtp: user.otp,
  //     enteredOtp: otp,
  //     expiresAt: user.otp_expires_at,
  //     noOfTries: user.no_of_tries,
  //   });

  //   // STEP 4: OTP Expired
  //   if (
  //     user.otp == otp &&
  //     Date.now() > new Date(user.otp_expires_at).getTime()
  //   ) {
  //     console.log('OTP expired');
  //     user.otp = null;
  //     user.otp_expires_at = null;
  //     user.no_of_tries = 0;
  //     await user.save();
  //     return 'OTP_EXPIRED';
  //   }

  //   // STEP 5: OTP Invalid
  //   if (user.otp !== otp) {
  //     console.log('Invalid OTP entered');
  //     user.no_of_tries = (user.no_of_tries || 0) + 1;

  //     if (user.no_of_tries >= 3) {
  //       console.log('OTP limit reached');
  //       user.otp = null;
  //       user.otp_expires_at = null;
  //       user.no_of_tries = 0;
  //       await user.save();
  //       return 'LIMIT_REACHED';
  //     } else {
  //       await user.save();
  //       return 'INVALID_OTP';
  //     }
  //   }

  //   // STEP 6: OTP Verified
  //   if (user.otp == otp) {
  //     console.log('OTP verified successfully');
  //     user.otp = null;
  //     user.otp_expires_at = null;
  //     user.no_of_tries = 0;
  //     await user.save();

  //     if (request.body.api_type === 'update_password') {
  //       console.log('OTP verified for password update');
  //       return 'OTP_VERIFIED';
  //     }

  //     request.user = user;
  //     request.body.type = role;

  //     let vendorData = null;
  //     let restaurantData = null;

  //     if (role === 'vendor') {
  //       // Get restaurant by vendor ID
  //       restaurantData = await this.restaurantModel.findOne({
  //         vendor_id: new mongoose.Types.ObjectId(user._id.toString()),
  //       });

  //       request.body.restaurant_id = restaurantData?._id?.toString() || null;
  //     } else if (role === 'team-member') {
  //       // Get vendor from team member's populated vendor_id
  //       vendorData = await this.vendorModel.findOne({
  //         _id: user.vendor_id?._id || user.vendor_id,
  //       });
  //       request.body.vendor_id = vendorData?._id?.toString() || null;

  //       if (vendorData) {
  //         restaurantData = await this.restaurantModel.findOne({
  //           vendor_id: new mongoose.Types.ObjectId(vendorData._id.toString()),
  //         });
  //       }
  //     }

  //     const loginUser = await this.authService.login(request);
  //     if (!loginUser) {
  //       console.log('Login failed');
  //       return 'faliure';
  //     }

  //     loginUser.access_token = request.user.token;
  //     loginUser.role = role;

  //     if (role === 'vendor') {
  //       loginUser.restaurant = restaurantData || null;
  //       console.log('Vendor login: added restaurant');
  //     } else if (role === 'team-member') {
  //       loginUser.vendor = vendorData || null;
  //       loginUser.restaurant = restaurantData || null;
  //       console.log('Team member login: added vendor & restaurant');
  //     }

  //     console.log('Final login response:', loginUser);
  //     return transformSpecifiedTimings(loginUser);
  //   }

  //   console.log('Unexpected failure in OTP verification');
  //   return 'faliure';
  // }

  async verifyOtp(request: any, phone?: number, email?: string, otp?: number) {
    let user: any = null;
    let role: 'vendor' | 'team-member' = 'vendor';
    //  console.log('check role:', request.body);
    //  console.log('Verifying OTP for:', { phone, email, otp });

    // STEP 1: Check Vendor
    if (phone) {
      user = await this.findOneByPhone(phone);
      //   console.log('Vendor found by phone:', user);
    } else if (email) {
      user = await this.findOneByEmail(email);
      // console.log('Vendor found by email:', user);
    }

    // STEP 2: If vendor not found, check Team Member
    if (!user) {
      if (phone) {
        user = await this.teamModel
          .findOne({ phone, is_active: true })
          .populate('vendor_id');

        //      console.log('Team member found by phone:', user);
      } else if (email) {
        user = await this.teamModel
          .findOne({ email, is_active: true })
          .populate('vendor_id');
        // console.log('Team member found by email:', user);
      }

      if (user) role = 'team-member';
    }

    // STEP 3: If no user found
    if (!user) {
      console.log('No user found');
      return 'NOT_EXIST';
    }

    // console.log('User OTP details:', {
    //   storedOtp: user.otp,
    //   enteredOtp: otp,
    //   expiresAt: user.otp_expires_at,
    //   noOfTries: user.no_of_tries,
    // });

    // STEP 4: OTP Expired
    if (
      user.otp == otp &&
      Date.now() > new Date(user.otp_expires_at).getTime()
    ) {
      console.log('OTP expired');
      user.otp = null;
      user.otp_expires_at = null;
      user.no_of_tries = 0;
      await user.save();
      return 'OTP_EXPIRED';
    }

    // STEP 5: OTP Invalid
    if (user.otp !== otp) {
      console.log('Invalid OTP entered');
      user.no_of_tries = (user.no_of_tries || 0) + 1;

      if (user.no_of_tries >= 3) {
        console.log('OTP limit reached');
        user.otp = null;
        user.otp_expires_at = null;
        user.no_of_tries = 0;
        await user.save();
        return 'LIMIT_REACHED';
      } else {
        await user.save();
        return 'INVALID_OTP';
      }
    }

    // STEP 6: OTP Verified
    if (user.otp == otp) {
      console.log('OTP verified successfully');
      user.otp = null;
      user.otp_expires_at = null;
      user.no_of_tries = 0;
      await user.save();

      if (request.body.api_type === 'update_password') {
        console.log('OTP verified for password update');
        return 'OTP_VERIFIED';
      }

      // Set user and type
      request.user = user;
      // console.log('check role:', request.user);
      request.body.type = role === 'vendor' ? 'vendor' : user.type || 'custom'; // 👈 Correct role here

      //  console.log('check role:', request.user);

      if (role === 'vendor') {
        request.body.type = 'vendor';
      } else if (user?.roles?.name) {
        request.body.type = user.roles.name;
      } else {
        request.body.type = 'team-member';
      }

      let vendorData = null;
      let restaurantData = null;

      if (role === 'vendor') {
        restaurantData = await this.restaurantModel.findOne({
          vendor_id: new mongoose.Types.ObjectId(user._id.toString()),
        });

        request.body.restaurant_id = restaurantData?._id?.toString() || null;
      } else {
        // Team member
        vendorData = await this.vendorModel.findOne({
          _id: user.vendor_id?._id || user.vendor_id,
        });
        request.body.vendor_id = vendorData?._id?.toString() || null;
        restaurantData = await this.restaurantModel.findOne({
          vendor_id: new mongoose.Types.ObjectId(user.vendor_id.toString()),
        });

        request.body.restaurant_id = restaurantData?._id?.toString() || null;
      }

      const loginUser = await this.authService.login(request);
      if (!loginUser) {
        console.log('Login failed');
        return 'faliure';
      }

      loginUser.access_token = request.user.token;
      loginUser.role = request.body.type; // 👈 Set correct role for response
      // console.log('User logged in with role:', loginUser);

      if (role === 'vendor') {
        loginUser.restaurant = restaurantData || null;
        // Assign static permissions for vendors
        const staticVendorPermissions = [
          { id: 1, active: 1, name: 'Menu Management' },
          { id: 2, active: 1, name: 'Menu Item in-stock / out of stock' },
          { id: 3, active: 1, name: 'Store Online / Offline' },
          { id: 4, active: 1, name: 'Manage Team members' },
          { id: 5, active: 1, name: 'Payments' },
          { id: 6, active: 1, name: 'Orders Management (Accept / Decline)' },
          {
            id: 7,
            active: 1,
            name: 'Orders Management (Status update once accepted)',
          },
          { id: 8, active: 1, name: 'Order History' },
          { id: 9, active: 1, name: 'Offers' },
          { id: 10, active: 1, name: 'Business Profile update' },
          {
            id: 11,
            active: 1,
            name: 'Settings (feedback, FSSAI document, bank details, time management etc.)',
          },
          { id: 12, active: 1, name: 'Product Management' },
        ];

        loginUser.permissions = staticVendorPermissions;
        // ✅ Save static permissions into vendor table (if not already saved)
        await this.vendorModel.updateOne(
          { _id: user._id },
          { $set: { permissions: staticVendorPermissions, role: 'vendor' } },
        );
        //   console.log('Vendor login: added restaurant');
      } else {
        loginUser.vendor = vendorData || null;
        loginUser.restaurant = restaurantData || null;
        await this.teamModel.updateOne(
          { _id: user._id },
          {
            $set: { role: user.roles.name },
          },
        );

        //  console.log('Team member login: added vendor & restaurant');
      }

      // console.log('Final login response:', loginUser);
      return transformSpecifiedTimings(loginUser);
    }

    console.log('Unexpected failure in OTP verification');
    return 'faliure';
  }

  async findOneByPhone(phone: number): Promise<Vendor | null> {
    return await this.vendorModel.findOne({ phone, is_deleted: false }).exec();
  }
  async findOneByEmail(email: string): Promise<Vendor | null> {
    return this.vendorModel.findOne({ email, is_deleted: false }).exec();
  }

  async checkVendorRolePermission(
    teammember_id: string,
    incomingRole: {
      id: number;
      name: string;
      active: boolean;
    },
    incomingPermissions: Array<{
      id: number;
      name: string;
      active: boolean;
    }>,
  ): Promise<boolean> {
    // console.log('--- Checking Vendor Role Permission ---');
    // console.log('Incoming Role:', incomingRole);
    // console.log('Incoming Permissions:', incomingPermissions);

    // If role is vendor, skip checking
    if (incomingRole.name.toLowerCase() === 'vendor') {
      //  console.log('Vendor role detected, skipping permission check.');
      return true;
    }

    // Fetch team member's permissions from DB
    const teamMember = await this.teamModel.findById(teammember_id).lean();

    if (!teamMember) {
      console.log('Team member not found');
      return false;
    }

    // console.log('Team Member Role:', teamMember.roles);
    // console.log('Team Member Permissions:', teamMember.permissions);

    // Compare role
    if (
      teamMember.roles.id !== incomingRole.id ||
      teamMember.roles.name !== incomingRole.name
    ) {
      console.log('Role mismatch');
      return false;
    }

    // Compare permission arrays length
    if (teamMember.permissions.length !== incomingPermissions.length) {
      console.log('Permissions count mismatch');
      return false;
    }

    // Compare each permission
    for (const perm of incomingPermissions) {
      const match = teamMember.permissions.find(
        (p) =>
          p.id === perm.id && p.name === perm.name && p.active === perm.active,
      );
      if (!match) {
        console.log('Permission mismatch found:', perm);
        return false;
      }
    }

    console.log('All permissions matched successfully');
    return true;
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
      //   { $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true } },
      { $sort: { createdAt: -1 } }, // ✅ sort by vendor createdAt
    ]);
  }

  // async findOne(vendor_id) {
  //   return await vendorWithRestaurant(this.vendorModel, vendor_id);
  // }
  async findOne(vendor_id) {
    const data = await vendorWithRestaurant(this.vendorModel, vendor_id);
    return Array.isArray(data) ? data[0] : data; // return first item if array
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

      // ✅ Send Email for New Account Creation
      try {
        const emailSubject =
          'Your Vendor Account has been Created Successfully - Duuit';
        const emailHtmlMessage = `
                                  <!DOCTYPE html>
                                  <html lang="en">
                                  <head>
                                    <meta charset="UTF-8" />
                                    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
                                    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                                    <title>Vendor Account Created - Duuit</title>
                                  </head>
                                  <body style="margin: 0; padding: 0; background-color: #f8f9fa; font-family: Arial, sans-serif;">

                                    <div style="max-width: 600px; margin: auto; padding: 20px;">
                                      
                                      <!-- Header -->
                                      // <div style="text-align: center; padding: 20px 0;">
                                      //   <!-- Replace with your actual logo URL -->
                                      //   <img src="https://duuitt-admin.hsdevbox.com/assets/logo-CTirNmKS.png" alt="Duuit Logo" style="max-width: 150px;" />
                                      // </div>

                                      <!-- Card -->
                                      <div style="background-color: #ffffff; padding: 25px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
                                        
                                        <h2 style="color: #28a745; text-align: center; margin-bottom: 20px;">
                                          Welcome to Duuit!
                                        </h2>
                                        
                                        <p style="font-size: 16px; color: #333;">
                                          Hi <strong>${data1.name}</strong>,
                                        </p>
                                        
                                        <p style="font-size: 15px; color: #555;">
                                          We’re excited to let you know that your vendor account has been 
                                          <strong style="color: #28a745;">successfully created</strong> on Duuit.
                                        </p>
                                        
                                        <p style="font-size: 15px; color: #555;">
                                          You can now manage your restaurant, track orders, and grow your business with us.
                                        </p>

                                        <!-- Button -->
                                        <div style="text-align: center; margin: 30px 0;">
                                          <a href="https://duuitt-vendor-frontend.vercel.app/" 
                                            style="background-color: #28a745; color: white; padding: 14px 28px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 16px; display: inline-block;">
                                            Login to Vendor Portal
                                          </a>
                                        </div>

                                        <p style="font-size: 14px; color: #777;">
                                          If you did not request this account, please contact our support team immediately.
                                        </p>
                                        
                                        <p style="margin-top: 25px; font-size: 15px; color: #555;">
                                          Best regards,<br/>
                                          <strong>The Duuit Team</strong>
                                        </p>

                                      </div>

                                      <!-- Footer -->
                                      <div style="text-align: center; font-size: 12px; color: #888; margin-top: 20px;">
                                        © ${new Date().getFullYear()} Duuit. All rights reserved.
                                      </div>

                                    </div>

                                  </body>
                                  </html>
                                  `;

        await this.emailService.sendMailToUser({
          to: data1.email,
          subject: emailSubject,
          body: emailHtmlMessage,
          isHtml: true,
        });
      } catch (err) {
        console.error('Failed to send account creation email:', err);
      }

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
        name: body.name,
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
        {
          $lookup: {
            from: 'vendors',
            localField: 'vendor_id',
            foreignField: '_id',
            as: 'vendor',
          },
        },
        { $unwind: { path: '$restaurant', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$vendor', preserveNullAndEmptyArrays: true } },
      ]);

      return freshTeamData.length > 0 ? freshTeamData[0] : null;
    }

    return null;
  }

  async saveVendorFCMToken(
    updateVendorDto: UpdateVendorDto,
    userteam?: string,
  ) {
    const { vendor_id, device_id, fcm_token } = updateVendorDto;
    const vendorObjectId = new Types.ObjectId(vendor_id);
    const teammeberObjectId = new Types.ObjectId(userteam);

    if (userteam) {
      // 🎯 For team members
      const teamMember = await this.teamModel.findById(userteam);

      // if (!teamMember) {
      //   return {
      //     success: false,
      //     message: 'Team member not found',
      //     data: null,
      //   };
      // }

      // ✅ Update FCM token and device ID for team member
      await this.teamModel.updateOne(
        { _id: userteam },
        {
          $set: {
            device_id,
            fcm_token,
          },
        },
      );

      // ✅ Save device token for team member
      // ------------------- NEW DEVICE TOKEN LOGIC START -------------------
      const existingDevice = await this.deviceTokenModel.findOne({
        vendorteam_id: teammeberObjectId,
        device_id,
      });

      if (!existingDevice) {
        // 🔹 Create new if no entry exists
        await this.deviceTokenModel.create({
          vendorteam_id: teammeberObjectId,
          restaurant_id: teamMember.restaurant_id,
          device_id,
          fcm_token,
        });
      } else if (existingDevice.fcm_token !== fcm_token) {
        // 🔹 Update only if token has changed
        await this.deviceTokenModel.updateOne(
          { _id: existingDevice._id },
          { $set: { fcm_token } },
        );
      }
      // ------------------- DEVICE TOKEN LOGIC END -------------------

      // ✅ Lookup restaurant using vendor_id
      const result = await this.vendorModel.aggregate([
        { $match: { _id: vendorObjectId } },
        {
          $lookup: {
            from: 'restaurants',
            localField: '_id',
            foreignField: 'vendor_id',
            as: 'restaurant',
          },
        },
        {
          $unwind: {
            path: '$restaurant',
            preserveNullAndEmptyArrays: true,
          },
        },
      ]);

      const vendorData = result[0];

      return {
        success: true,
        message: 'FCM token updated successfully for team member',
        data: {
          _id: teamMember._id,
          name: teamMember.name,
          device_id,
          fcm_token,
          role: teamMember.role,
          roles: teamMember.roles,
          permissions: teamMember.permissions,
          vendor_id: teamMember.vendor_id,
          profile_pic: teamMember.profile_pic,
          phone: teamMember.phone || null,
          email: teamMember.email || null,
          createdAt: vendorData.createdAt || null,
          bank_detail: vendorData.bank_detail || null,
          fssai_detail: vendorData.fssai_detail || null,
          gstn_detail: vendorData.gstn_detail || null,
          pan_detail: vendorData.pan_detail || null,
          is_kyc_completed: vendorData.is_kyc_completed || false,
          is_active: vendorData.is_active || null,
          restaurant: vendorData?.restaurant || null,
        },
      };
    } else {
      // 🎯 For vendor
      await this.vendorModel.updateOne(
        { _id: vendorObjectId },
        {
          $set: {
            device_id,
            fcm_token,
          },
        },
      );

      const result = await this.vendorModel.aggregate([
        { $match: { _id: vendorObjectId } },
        {
          $lookup: {
            from: 'restaurants',
            localField: '_id',
            foreignField: 'vendor_id',
            as: 'restaurant',
          },
        },
        {
          $unwind: {
            path: '$restaurant',
            preserveNullAndEmptyArrays: true,
          },
        },
      ]);

      const vendorData = result[0];

      // if (!vendorData) {
      //   return {
      //     success: false,
      //     message: 'Vendor not found after update',
      //     data: null,
      //   };
      // }

      // ✅ NEW: Save device token for vendor
      // ------------------- NEW DEVICE TOKEN LOGIC START -------------------
      const existingDevice = await this.deviceTokenModel.findOne({
        vendorteam_id: vendorObjectId,
        device_id,
      });

      if (!existingDevice) {
        // 🔹 Create new
        await this.deviceTokenModel.create({
          vendorteam_id: vendorObjectId,
          restaurant_id: vendorData.restaurant?._id ?? null,
          device_id,
          fcm_token,
        });
      } else if (existingDevice.fcm_token !== fcm_token) {
        // 🔹 Update only if changed
        await this.deviceTokenModel.updateOne(
          { _id: existingDevice._id },
          { $set: { fcm_token } },
        );
      }
      // ------------------- NEW DEVICE TOKEN LOGIC END -------------------

      return {
        success: true,
        message: 'FCM token updated successfully for vendor',
        data: {
          _id: vendorData._id,
          name: vendorData.name,
          device_id: vendorData.device_id,
          fcm_token: vendorData.fcm_token,
          email: vendorData.email || null,
          profile_pic: vendorData.profile_pic,
          permissions: vendorData.permissions,
          role: vendorData.role,
          bank_detail: vendorData.bank_detail || null,
          fssai_detail: vendorData.fssai_detail || null,
          gstn_detail: vendorData.gstn_detail || null,
          pan_detail: vendorData.pan_detail || null,
          is_kyc_completed: vendorData.is_kyc_completed || false,
          is_active: vendorData.is_active || null,
          phone: vendorData.phone || null,
          createdAt: vendorData.createdAt || null,
          restaurant: vendorData.restaurant || null,
        },
      };
    }
  }

  async logout(vendorId: string | null, teamMemberId: string | null) {
    const conditions: any = {};

    if (vendorId) {
      conditions.vendorteam_id = vendorId; // 🔁 Corrected field
    }

    if (teamMemberId) {
      conditions.vendorteam_id = teamMemberId; // 🔁 Still same field used for both
    }

    if (Object.keys(conditions).length > 0) {
      const result = await this.deviceTokenModel.deleteMany(conditions);
      console.log(
        `🗑️ Device tokens removed for logout`,
        conditions,
        `Deleted count: ${result.deletedCount}`,
      );
    } else {
      console.log(`⚠️ No conditions set for logout`);
    }
  }

  async deleteVendor(vendorId: string) {
    // ✅ START: Fetch and soft-delete vendor record
    const vendor = await this.vendorModel.findById({ _id: vendorId });

    if (!vendor) {
      throw new Error(`Vendor with ID ${vendorId} not found`);
    }

    vendor.is_deleted = true;
    vendor.is_active = false;
    vendor.is_kyc_completed = false;
    vendor.fcm_token = null;
    vendor.device_id = null;

    if (vendor.phone) {
      vendor.phone = Number(String(vendor.phone) + '000');
    }

    await vendor.save();
    // ✅ END

    // ✅ START: Set restaurant offline
    const restaurant = await this.restaurantModel.findOne({
      vendor_id: vendorId,
    });

    if (restaurant) {
      restaurant.is_online = false;
      await restaurant.save();

      // ✅ START: Remove all device tokens associated with this restaurant
      await this.deviceTokenModel.deleteMany({
        restaurant_id: restaurant._id,
      });
      // ✅ END
    }
    // ✅ END
  }

  async changeVendorStatus(body: any) {
    const {
      vendor_id,
      is_blocked,
      blocked_reason,
      is_suspended,
      suspended_reason,
      suspended_until,
    } = body;

    const vendor = await this.vendorModel.findById(vendor_id);
    if (!vendor) {
      return {
        statusCode: 404,
        status: 'failure',
        message: 'Vendor not found',
      };
    }

    let emailSubject = '';
    let emailHtmlMessage = '';

    // ✅ Handle Block
    if (typeof is_blocked === 'boolean') {
      vendor.is_blocked = is_blocked;

      if (is_blocked) {
        if (!blocked_reason) {
          return {
            statusCode: 400,
            status: 'failure',
            message: 'Blocked reason is required when blocking a vendor',
          };
        }

        vendor.blocked_reason = blocked_reason;

        // ✅ START: Set restaurant offline
        const restaurant = await this.restaurantModel.findOne({
          vendor_id: vendor_id,
        });

        if (restaurant) {
          restaurant.is_online = false;
          await restaurant.save();
        }

        emailSubject = 'Your account has been blocked';
        emailHtmlMessage = `
        <div style="font-family: Arial, sans-serif; color: #333;">
          <p>Dear <strong>${vendor.name}</strong>,</p>
          <p>Your vendor account has been <span style="color: red;"><strong>blocked</strong></span> for the following reason:</p>
          <blockquote style="border-left: 4px solid #e74c3c; padding-left: 15px; margin: 15px 0;">
            ${blocked_reason}
          </blockquote>
          <p>Please contact our support team if you need more information.</p>
          <p>Regards,<br/>Support Team</p>
        </div>`;

        await this.sendVendorBlockSuspendNotification(
          vendor,
          restaurant,
          'blocked',
          blocked_reason,
        );
      } else {
        vendor.blocked_reason = '';

        // ✅ START: Set restaurant offline
        const restaurant = await this.restaurantModel.findOne({
          vendor_id: vendor_id,
        });

        if (restaurant) {
          restaurant.is_online = true;
          await restaurant.save();
        }

        emailSubject = 'Your account has been unblocked';
        emailHtmlMessage = `
        <div style="font-family: Arial, sans-serif; color: #333;">
          <p>Dear <strong>${vendor.name}</strong>,</p>
          <p>Your vendor account has been <span style="color: green;"><strong>unblocked</strong></span>.</p>
          <p>You may now continue using our platform as usual.</p>
          <p>Regards,<br/>Support Team</p>
        </div>`;
        await this.sendVendorBlockSuspendNotification(
          vendor,
          restaurant,
          'unblocked',
        );
      }
    }

    // ✅ Handle Suspend
    if (typeof is_suspended === 'boolean') {
      vendor.is_suspended = is_suspended;

      if (is_suspended) {
        if (!suspended_reason) {
          return {
            statusCode: 400,
            status: 'failure',
            message: 'Suspended reason is required when suspending a vendor',
          };
        }

        vendor.suspended_reason = suspended_reason;
        vendor.suspended_until = suspended_until
          ? new Date(suspended_until)
          : null;

        // ✅ START: Set restaurant offline
        const restaurant = await this.restaurantModel.findOne({
          vendor_id: vendor_id,
        });

        if (restaurant) {
          restaurant.is_online = false;
          await restaurant.save();
        }

        // Only override email if block email was not set
        if (!emailSubject) {
          emailSubject = 'Your account has been suspended';
          emailHtmlMessage = `
          <div style="font-family: Arial, sans-serif; color: #333;">
            <p>Dear <strong>${vendor.name}</strong>,</p>
            <p>Your vendor account has been <span style="color: orange;"><strong>suspended</strong></span> until <strong>${vendor.suspended_until?.toDateString()}</strong> for the following reason:</p>
            <blockquote style="border-left: 4px solid #f39c12; padding-left: 15px; margin: 15px 0;">
              ${suspended_reason}
            </blockquote>
            <p>Please contact our support team for assistance or clarification.</p>
            <p>Regards,<br/>Support Team</p>
          </div>`;
        }

        await this.sendVendorBlockSuspendNotification(
          vendor,
          restaurant,
          'suspended',
          suspended_reason,
          vendor.suspended_until,
        );
      } else {
        vendor.suspended_reason = '';
        vendor.suspended_until = null;

        // ✅ START: Set restaurant offline
        const restaurant = await this.restaurantModel.findOne({
          vendor_id: vendor_id,
        });

        if (restaurant) {
          restaurant.is_online = true;
          await restaurant.save();
        }

        // Only override email if block email was not set
        if (!emailSubject) {
          emailSubject = 'Your account has been unsuspended';
          emailHtmlMessage = `
          <div style="font-family: Arial, sans-serif; color: #333;">
            <p>Dear <strong>${vendor.name}</strong>,</p>
            <p>Your vendor account has been <span style="color: green;"><strong>unsuspended</strong></span> and is now active again.</p>
            <p>You may resume your operations on our platform.</p>
            <p>Regards,<br/>Support Team</p>
          </div>`;
        }
        await this.sendVendorBlockSuspendNotification(
          vendor,
          restaurant,
          'unsuspended',
        );
      }
    }

    await vendor.save();

    // ✅ Send Email if needed
    if (emailSubject && vendor.email) {
      try {
        await this.emailService.sendMailAccountBlockSuspended({
          to: vendor.email,
          subject: emailSubject,
          body: emailHtmlMessage,
          isHtml: true,
        });
      } catch (err) {
        console.error('Failed to send vendor status email:', err);
      }
    }

    return {
      statusCode: 200,
      status: 'success',
      message: 'Vendor status updated successfully',
      data: {
        is_blocked: vendor.is_blocked,
        blocked_reason: vendor.blocked_reason,
        is_suspended: vendor.is_suspended,
        suspended_until: vendor.suspended_until,
      },
    };
  }

  private async sendVendorBlockSuspendNotification(
    vendor: any,
    restaurant: any,
    type: 'blocked' | 'unblocked' | 'suspended' | 'unsuspended',
    reason?: string,
    suspended_until?: Date,
  ) {
    const tokens = await this.deviceTokenModel.find({
      vendorteam_id: vendor._id,
      fcm_token: { $ne: null },
    });

    if (!tokens || tokens.length === 0) {
      console.log(`⚠️ No FCM tokens found for vendor ${vendor?._id}`);
      return;
    }

    // Convert Mongoose docs to plain JS objects
    const vendorData = vendor.toObject?.() || vendor;
    const restaurantData = restaurant?.toObject?.() || restaurant;

    let title = '';
    let body = '';

    switch (type) {
      case 'blocked':
        title = '🚫 Account Blocked';
        body = `Your account has been blocked. Reason: ${reason}`;
        break;
      case 'unblocked':
        title = '✅ Account Unblocked';
        body = `Your account has been unblocked and is now active.`;
        break;
      case 'suspended':
        title = '⏸️ Account Suspended';
        body = `Your account has been suspended until ${suspended_until?.toDateString()}. Reason: ${reason}`;
        break;
      case 'unsuspended':
        title = '✅ Account Unsuspended';
        body = `Your account has been unsuspended and is now active.`;
        break;
    }

    const notificationData = {
      type,
      reason: reason || '',
      suspended_until: suspended_until?.toISOString() || '',
      vendor: vendorData,
      _id: restaurantData.name,
      address: restaurantData.address,
      is_online: restaurantData.is_online,
    };

    const sendPromises = tokens.map((tokenDoc) => {
      const message = {
        token: tokenDoc.fcm_token,
        notification: {
          title,
          body,
        },
        data: {
          route: 'vendorBlockSuspend',
          notification_data: JSON.stringify(notificationData),
        },
      };

      return this.firebaseVendor
        .messaging()
        .send(message)
        .then((res) =>
          console.log(
            `✅ Vendor status notification sent to ${tokenDoc.fcm_token}`,
            res,
          ),
        )
        .catch((err) =>
          console.error(
            `❌ Error sending vendor status notification:`,
            err.message,
          ),
        );
    });

    await Promise.all(sendPromises);
  }
}
