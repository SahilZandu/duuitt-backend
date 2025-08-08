import {
  BadRequestException,
  Injectable,
  NotFoundException,
  HttpStatus,
  Inject,
  forwardRef,
  HttpException,
} from '@nestjs/common';
import { CreateRiderDto } from './dto/create-rider.dto';
import { UpdateRiderDto } from './dto/update-rider.dto';
import { Rider } from './entities/rider.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import {
  encryptPassword,
  decryptPassword,
} from 'src/common/utilities/encrypting_&_decrypting_password';
import { generateNumericOtp } from 'src/common/utilities/generateOtp';
import { EmailService } from 'src/common/utilities/send_emails';
import { AuthService } from '../auth/auth.service';
import { _500_error, getObjectId } from 'src/common/utilities/500';
import { RiderRequest } from './entities/rider-request';
import { TempOtp } from 'src/customer/schemas/temp-otp.schema';
import { lastValueFrom } from 'rxjs';
import { HttpService } from '@nestjs/axios';
import { UpdateRiderStatusDto } from './dto/update-rider-status.dto';
@Injectable()
export class RidersService {
  constructor(
    @InjectModel('TempOtp') private tempOtpModel: Model<TempOtp>,
    @InjectModel(Rider.name) private readonly riderModel: Model<Rider>,
    private readonly emailService: EmailService,
    private readonly authService: AuthService,
    @InjectModel(RiderRequest.name)
    private readonly riderRequestModel: Model<RiderRequest>,
    @Inject('FIREBASE_RIDER') private readonly firebaseRider,
    // ✅ Add this line:
    private readonly httpService: HttpService,
  ) {}

  async checkIfExists(createRiderDto: CreateRiderDto): Promise<Rider | null> {
    let rider: Rider | null;

    // First, check by phone, then by email
    if (createRiderDto.phone) {
      rider = await this.riderModel
        .findOne({ phone: createRiderDto.phone })
        .exec();
    }

    if (!rider && createRiderDto.email) {
      rider = await this.riderModel
        .findOne({ email: createRiderDto.email })
        .exec();
    }

    return rider;
  }

  async create(createRiderDto: CreateRiderDto, request: any) {
    const { phone, email, password } = createRiderDto;
    let existingRider: Rider | null;

    // ✅ Case 1: Phone-based login/signup (no password check)
    if (phone) {
      existingRider = await this.riderModel.findOne({ phone }).exec();

      if (existingRider?.is_deleted) {
        return 'ACCOUNT_DEACTIVATED';
      }

      if (existingRider?.is_blocked) {
        return 'ACCOUNT_BLOCKED';
      }
      if (existingRider?.is_suspended) {
        return 'ACCOUNT_SUSPENDED';
      }

      const otpResult = await this.sendOtp(phone, email);

      if (!otpResult) {
        throw new BadRequestException('OTP generation failed');
      }

      const otp =
        typeof otpResult === 'object' &&
        otpResult !== null &&
        'otp' in otpResult
          ? otpResult.otp
          : otpResult;

      await this.tempOtpModel.findOneAndUpdate(
        { phone, type: 'rider' },
        {
          phone,
          email,
          otp,
          otpExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
          type: 'rider',
        },
        { upsert: true, new: true },
      );

      return otp;
    }

    // ✅ Case 2: Email-based login/signup (password required)
    else if (email) {
      if (!password) {
        return 'NO_PASSWORD';
      }

      existingRider = await this.riderModel.findOne({ email }).exec();

      if (existingRider?.is_deleted) {
        return 'ACCOUNT_DEACTIVATED';
      }

      if (existingRider?.is_blocked) {
        return 'ACCOUNT_BLOCKED';
      }
      if (existingRider?.is_suspended) {
        return 'ACCOUNT_SUSPENDED';
      }

      if (!existingRider) {
        const otpResult = await this.sendOtp(phone, email);

        if (!otpResult) {
          throw new BadRequestException('OTP generation failed');
        }

        const otp =
          typeof otpResult === 'object' &&
          otpResult !== null &&
          'otp' in otpResult
            ? otpResult.otp
            : otpResult;

        const encryptedPassword = await encryptPassword(password);

        await this.tempOtpModel.findOneAndUpdate(
          { email, type: 'rider' },
          {
            phone,
            email,
            password: encryptedPassword,
            otp,
            otpExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
            type: 'rider',
          },
          { upsert: true, new: true },
        );

        return otp;
      } else {
        if (!existingRider.password) {
          return 'PASSWORD_REQUIRED';
        }

        const decryptedPassword = await decryptPassword(
          existingRider.password,
          password,
        );
        if (decryptedPassword !== password) {
          return 'INVALID_PASSWORD';
        }

        const otpResult = await this.sendOtp(phone, email);

        if (!otpResult) {
          throw new BadRequestException('OTP generation failed');
        }

        const otp =
          typeof otpResult === 'object' &&
          otpResult !== null &&
          'otp' in otpResult
            ? otpResult.otp
            : otpResult;

        await this.tempOtpModel.findOneAndUpdate(
          { email, type: 'rider' },
          {
            phone,
            email,
            otp,
            otpExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
            type: 'rider',
          },
          { upsert: true, new: true },
        );

        return otp;
      }
    }

    return 'INVALID_REQUEST';
  }

  async updateBasicInfo(basicInfoDto, rider_id) {
    // Handle email uniqueness check
    if (basicInfoDto.email && basicInfoDto.email.trim() !== '') {
      const emailOwner = await this.riderModel.findOne({
        email: basicInfoDto.email,
      });

      if (emailOwner && emailOwner._id.toString() !== rider_id) {
        return 'EMAIL_EXISTS';
      }
    } else {
      // If email is not provided, set to null
      basicInfoDto.email = null;
    }

    // Handle phone uniqueness check
    if (basicInfoDto.phone && basicInfoDto.phone.toString().trim() !== '') {
      const phoneOwner = await this.riderModel.findOne({
        phone: basicInfoDto.phone,
      });

      if (phoneOwner && phoneOwner._id.toString() !== rider_id) {
        return 'PHONE_EXISTS';
      }
    } else {
      basicInfoDto.phone = null;
    }

    // Update the rider
    return await this.riderModel.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(rider_id),
      },
      {
        $set: { ...basicInfoDto },
      },
      {
        new: true,
      },
    );
  }

  async findAll(limit: number = 10, page: number = 1, selectFields?: string[]) {
    const skip = (page - 1) * limit;

    const projection = selectFields
      ? selectFields.reduce((acc, field) => {
          acc[field] = 1;
          return acc;
        }, {})
      : {};

    const [riders, total] = await Promise.all([
      this.riderModel
        .find({})
        .skip(skip)
        .limit(limit)
        .sort({ _id: 1 })
        .select(projection)
        .exec(),
      this.riderModel.countDocuments().exec(),
    ]);

    return {
      riders,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }
  // Method in the service to fetch all riders who are online and available
  async allRidersWithoutPagination() {
    return await this.riderModel.find({
      is_deleted: false,
      is_online: true, //  only online riders are fetched
      availability_status: 'available',
    });
  }

  async findOne(id: string) {
    const rider = await this.riderModel
      .findById(id)
      .select('_id firstName lastName email phone')
      .exec();

    if (!rider) {
      throw new BadRequestException(`Rider with id ${id} does not exist`);
    } else {
      return rider;
    }
  }

  async updateRider(dto, rider_id, key) {
    if (typeof dto === 'string') {
      dto = { value: dto }; // Convert string to an object with a 'value' key (or another key as needed)
    }
    if (key != 'profile_pic') {
      let data = new this.riderRequestModel({
        rider_id: getObjectId(rider_id),
        type: key,
        status: 'pending',
      });
      await data.save();
    }
    const user = await this.riderModel.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(rider_id),
      },
      {
        $set: { ...dto },
      },
      {
        new: true,
        runValidators: true,
      },
    );
    if (!user) {
      console.log('No rider found with that ID.');
      return null; // or handle accordingly
    }
    if (
      user.profile_pic &&
      user.vehicle_info &&
      user.vehicle_info.vehicle_type &&
      user.vehicle_license &&
      user.vehicle_license.license_number &&
      user.rc &&
      user.rc.expiry_date &&
      user.aadhar &&
      user.aadhar.aadhar_number &&
      user.pan &&
      user.pan.pan_number &&
      user.vehicle_insurance &&
      user.vehicle_insurance.expiry_date &&
      user.pcc &&
      user.pcc.expiry_date &&
      user.bank_detail &&
      user.bank_detail.account_number //checking bank detail
    ) {
      let x = await this.riderModel.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId(rider_id) },
        {
          $set: { is_profile_completed: true },
        },
        {
          new: true,
        },
      );
      return x;
    }
    return user;
  }

  //old code
  //Update Status fo rder requested docs and also updated to rider schema
  //  async updateRiderStatus(rider_id: string, status: 'pending' | 'approved' | 'declined', type: string) {
  //     const request = await this.riderRequestModel.findOne({
  //       rider_id: new mongoose.Types.ObjectId(rider_id) // Convert string to ObjectId
  //     });
  //     console.log('Request ftchd from db',request);

  //     if (!request) {
  //       return { statusCode: 404, status: 'failure', message: 'Request not found' };
  //     }

  //     request.status = status;
  //     await request.save();

  //     console.log("Updated request:", request);

  //     // If approved, update the rider's profile with the requested data
  //     if (status === 'approved') {
  //       await this.riderModel.findByIdAndUpdate(request.rider_id, {
  //         $set: { [request.type]: request.toObject() }, // Ensure only necessary fields are updated
  //       });
  //     }

  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       message: `Request ${status}`,
  //       data: request,
  //     };
  // }

  //new code for rider document verifications like pan,viechle info , pcc, bank
  // async updateRiderStatus(
  //   rider_id: string,
  //   status: 'pending' | 'approved' | 'declined',
  //   type: string
  // ) {
  //   // Fetch the request from the database
  //   const request = await this.riderRequestModel.findOne({
  //     rider_id: new mongoose.Types.ObjectId(rider_id),
  //     type, // Ensure we match the specific document type
  //   });

  //   console.log('Request fetched from DB:', request);

  //   if (!request) {
  //     return { statusCode: 404, status: 'failure', message: 'Request not found' };
  //   }

  //   // Update the request status
  //   request.status = status;
  //   await request.save();

  //   console.log("Updated request:", request);

  //   // If approved, update the rider's profile with the requested data
  //   if (status === 'approved') {
  //     await this.riderModel.findByIdAndUpdate(request.rider_id, {
  //       $set: { [request.type]: request.toObject() },
  //     });
  //   }

  //   // Fetch rider details to get the FCM token
  //   const rider = await this.riderModel.findById(rider_id);
  //   // console.log("Rider",rider);
  //   if (!rider || !rider.fcm_token) {
  //     console.log("Rider not found or missing FCM token.");
  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       message: `Request ${status} but notification not sent`,
  //       data: request,
  //     };
  //   }

  //   // Prepare the notification message
  //   const notificationMessage = {
  //     notification: {
  //       title: `Document ${status}`,
  //       body: `Your ${type} document status is now ${status}`,
  //     },
  //     data: {
  //       notification_data: JSON.stringify({
  //         rider_id,
  //         type,
  //         status,
  //       }),
  //       route: 'documentStatusUpdate',
  //     },
  //     token: rider.fcm_token,
  //     android: {
  //       priority: 'high',
  //       notification: {
  //         icon: 'ic_launcher',
  //         color: '#FF5733',
  //       },
  //     },
  //     apns: {
  //       headers: {
  //         'apns-priority': '10',
  //       },
  //       payload: {
  //         aps: {
  //           alert: {
  //             title: `Document ${status}`,
  //             body: `Your ${type} document status is now ${status}`,
  //           },
  //           'content-available': 1,
  //         },
  //       },
  //     },
  //   };

  //   // Send the notification
  //   try {
  //     await this.firebaseRider.messaging().send(notificationMessage);
  //     console.log("Notification sent successfully.");
  //   } catch (error) {
  //     console.error("Error sending notification:", error);
  //   }

  //   return {
  //     statusCode: 200,
  //     status: 'success',
  //     message: `Request ${status} and notification sent`,
  //     data: request,
  //   };
  // }

  //again new code : for rider doc verification
  // async updateRiderStatus(
  //   rider_id: string,
  //   status: 'pending' | 'approved' | 'declined',
  //   type: string,
  // ) {
  //   let previousStatus: 'pending' | 'approved' | 'declined' = 'pending';

  //   // Try to find the request
  //   const request = await this.riderRequestModel.findOne({
  //     rider_id: new mongoose.Types.ObjectId(rider_id),
  //     type,
  //   });

  //   if (request) {
  //     // Save previous status
  //     previousStatus = request.status as 'pending' | 'approved' | 'declined';

  //     // Update request status
  //     request.status = status;
  //     await request.save();

  //     // If previous status was pending and it's now approved/declined, mark profile incomplete
  //     if (previousStatus === 'pending') {
  //       await this.riderModel.findByIdAndUpdate(rider_id, {
  //         $set: {
  //           is_profile_completed: false,
  //           [`${type}.status`]: 'pending',
  //         },
  //       });
  //     }
  //   } else {
  //     console.warn(
  //       `No matching request found for rider_id=${rider_id}, type=${type}`,
  //     );
  //     return {
  //       statusCode: 404,
  //       status: 'failure',
  //       message: 'Request not found',
  //     };
  //   }

  //   // If approved, update ONLY the `status` field inside the rider's document section
  //   if (status === 'approved') {
  //     await this.riderModel.findByIdAndUpdate(rider_id, {
  //       $set: {
  //         [`${type}.status`]: 'approved',
  //       },
  //     });
  //   }

  //   // If declining an already approved request, remove it from the rider's profile
  //   if (previousStatus === 'approved' && status === 'declined') {
  //     await this.riderModel.findByIdAndUpdate(rider_id, {
  //       $unset: { [type]: '' },
  //     });
  //   }

  //   // Fetch rider details for FCM
  //   const rider = await this.riderModel.findById(rider_id);
  //   if (!rider || !rider.fcm_token) {
  //     console.log('Rider not found or missing FCM token.');
  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       message: `Request ${status} but notification not sent`,
  //       data: request,
  //     };
  //   }

  //   console.log(
  //     `Sending notification to rider ${rider_id}, token: ${rider.fcm_token}`,
  //   );

  //   // Prepare FCM message
  //   const notificationMessage = {
  //     notification: {
  //       title: `Document ${status}`,
  //       body: `Your ${type} document status is now ${status}`,
  //     },
  //     data: {
  //       notification_data: JSON.stringify({
  //         rider_id,
  //         type,
  //         status,
  //       }),
  //       route: 'documentStatusUpdate',
  //     },
  //     token: rider.fcm_token,
  //     android: {
  //       priority: 'high',
  //       notification: {
  //         icon: 'ic_launcher',
  //         color: '#FF5733',
  //       },
  //     },
  //     apns: {
  //       headers: {
  //         'apns-priority': '10',
  //       },
  //       payload: {
  //         aps: {
  //           alert: {
  //             title: `Document ${status}`,
  //             body: `Your ${type} document status is now ${status}`,
  //           },
  //           'content-available': 1,
  //         },
  //       },
  //     },
  //   };

  //   // Send notification
  //   try {
  //     await this.firebaseRider.messaging().send(notificationMessage);
  //     console.log('Notification sent successfully.');
  //   } catch (error) {
  //     console.error('Error sending notification:', error);

  //     // Handle invalid FCM token
  //     if (
  //       error.errorInfo?.code === 'messaging/registration-token-not-registered'
  //     ) {
  //       console.warn('Invalid FCM token, removing from DB');
  //       await this.riderModel.findByIdAndUpdate(rider_id, {
  //         $unset: { fcm_token: '' },
  //       });
  //     }
  //   }

  //   return {
  //     statusCode: 200,
  //     status: 'success',
  //     message: `Request ${status} and notification sent`,
  //     data: request,
  //   };
  // }
  async updateRiderStatus(
    rider_id: string,
    status: 'pending' | 'approved' | 'declined',
    type: string,
    reason?: string,
  ) {
    let previousStatus: 'pending' | 'approved' | 'declined' = 'pending';

    // Try to find the request
    const request = await this.riderRequestModel.findOne({
      rider_id: new mongoose.Types.ObjectId(rider_id),
      type,
    });

    if (!request) {
      console.warn(
        `No matching request found for rider_id=${rider_id}, type=${type}`,
      );
      return {
        statusCode: 404,
        status: 'failure',
        message: 'Request not found',
      };
    }

    // Save previous status
    previousStatus = request.status as 'pending' | 'approved' | 'declined';

    // Update request status
    request.status = status;
    await request.save();

    // Build the update object properly to handle nested fields
    const updateFields: any = {
      is_profile_completed: false,
    };

    // Always set the status
    updateFields[`${type}.status`] = status;

    // Add reason if declining and reason is provided
    if (status === 'declined' && reason) {
      updateFields[`${type}.reason`] = reason;
    }

    // Update the rider document
    await this.riderModel.findByIdAndUpdate(
      rider_id,
      { $set: updateFields },
      { new: true, runValidators: true },
    );

    // After updates, check if ALL documents are approved
    const requiredDocs = [
      'vehicle_info',
      'vehicle_license',
      'rc',
      'aadhar',
      'pan',
      'vehicle_insurance',
      // 'pcc',
      'bank_detail',
    ];

    const rider = await this.riderModel.findById(rider_id);
    console.log();

    if (rider) {
      const allApproved = requiredDocs.every((doc) => {
        return rider[doc]?.status === 'approved';
      });
      console.log(allApproved, 'is all approved');
      if (allApproved && rider.is_profile_completed !== true) {
        await this.riderModel.findByIdAndUpdate(rider_id, {
          $set: { is_profile_completed: true },
        });
      }
    }

    // Send email to rider about document status
    if (rider?.email) {
      const subject = `Your ${type} document status: ${status}`;
      const message = `
    <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;">
      <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 10px; padding: 30px; box-shadow: 0 0 10px rgba(0,0,0,0.1);">
        <h2 style="color: #333;">Document Status Updated</h2>
        <p style="font-size: 16px; color: #555;">
          Hello <strong>${rider.name || 'Rider'}</strong>,
        </p>
        <p style="font-size: 16px; color: #555;">
          Your <strong>${type}</strong> document status has been updated to:
        </p>
        <p style="font-size: 18px; font-weight: bold; color: ${
          status === 'approved'
            ? '#28a745'
            : status === 'declined'
              ? '#dc3545'
              : '#ffc107'
        };">${status.toUpperCase()}</p>
        <p style="font-size: 16px; color: #555;">
  Reason: <strong>${reason || 'No reason provided'}</strong>
</p>
        
        <p style="font-size: 16px; color: #555;">
          If you have questions, feel free to contact our support team.
        </p>
        <hr style="margin: 20px 0;" />
        <p style="font-size: 14px; color: #999;">Thank you,<br />Team Duuit</p>
      </div>
    </div>
  `;

      try {
        await this.emailService.sendRdierEmail(
          rider.email,
          subject,
          message,
          true,
        ); // 👈 pass `isHtml = true`
        console.log('Email sent successfully to rider.');
      } catch (err) {
        console.error('Failed to send email to rider:', err.message || err);
      }
    }

    // If no rider or no FCM token, exit early
    if (!rider || !rider.fcm_token) {
      console.log('Rider not found or missing FCM token.');
      return {
        statusCode: 200,
        status: 'success',
        message: `Request ${status} but notification not sent`,
        data: request,
      };
    }

    console.log(
      `Sending notification to rider ${rider_id}, token: ${rider.fcm_token}`,
    );

    // Prepare FCM message
    const notificationMessage = {
      notification: {
        title: `Document ${status}`,
        body: `Your ${type} document status is now ${status}`,
      },
      data: {
        notification_data: JSON.stringify({
          rider_id,
          type,
          status,
          reason: reason || '',
        }),
        route: 'documentStatusUpdate',
      },
      token: rider.fcm_token,
      android: {
        priority: 'high',
        notification: {
          icon: 'ic_launcher',
          color: '#FF5733',
        },
      },
      apns: {
        headers: {
          'apns-priority': '10',
        },
        payload: {
          aps: {
            alert: {
              title: `Document ${status}`,
              body: `Your ${type} document status is now ${status}`,
            },
            'content-available': 1,
          },
        },
      },
    };

    // Send notification
    try {
      await this.firebaseRider.messaging().send(notificationMessage);
      console.log('Notification sent successfully.');
    } catch (error) {
      console.error('Error sending notification:', error);

      // Handle invalid FCM token
      if (
        error.errorInfo?.code === 'messaging/registration-token-not-registered'
      ) {
        console.warn('Invalid FCM token, removing from DB');
        await this.riderModel.findByIdAndUpdate(rider_id, {
          $unset: { fcm_token: '' },
        });
      }
    }

    return {
      statusCode: 200,
      status: 'success',
      message: `Request ${status} and notification sent`,
      data: request,
    };
  }

  // delete a rider profile
  async remove(_id: string) {
    const rider = await this.riderModel
      .findOne({
        _id,
      })
      .exec();

    if (!rider) {
      throw new NotFoundException(`Customer with ID ${_id} not found`);
    }
    rider.is_deleted = true;
    rider.is_online = false;
    rider.is_profile_completed = false;

    if (rider.phone) {
      rider.phone = Number(String(rider.phone) + '000');
    }

    if (rider.email) {
      rider.email = null;
    }

    // Clean invalid status values
    const cleanStatusFields = [
      'vehicle_info',
      'vehicle_license',
      'rc',
      'aadhar',
      'pan',
      'vehicle_insurance',
      'pcc',
      'bank_detail',
    ];

    for (const field of cleanStatusFields) {
      if (rider[field] && rider[field].status === '') {
        rider[field].status = undefined; // or use a default like 'pending'
      }
    }

    // rider.is_deleted = true;
    await rider.save();
    return { deleted: true };
  }

  async update(updateRiderDto: UpdateRiderDto, user_id) {
    return await this.riderModel.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(user_id) },
      { $set: { ...updateRiderDto, updatedAt: new Date() } },
      { new: true },
    );
  }

  async findOneByPhone(phone: number): Promise<Rider | null> {
    return this.riderModel.findOne({ phone }).exec();
  }

  async findOneByEmail(email: string): Promise<Rider | null> {
    return this.riderModel.findOne({ email }).exec();
  }

  async getLoggedInRiderInfo(riderId) {
    return this.riderModel.findById(riderId).exec();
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
  // async sendOtp(phone?: number, email?: string) {
  //   let customer: Rider | null;
  //   let otp: number;
  //   const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // OTP valid for 15 minutes

  //   if (phone) {
  //     customer = await this.findOneByPhone(phone);
  //   } else if (email) {
  //     customer = await this.findOneByEmail(email);
  //   }
  //   if (customer) {
  //     // otp = generateNumericOtp(4);
  //     otp = 1234;

  //     if (phone) {
  //       customer.otp = otp;
  //       customer.otpExpiresAt = expiresAt;
  //       await customer.save();
  //       return { otp };
  //     } else if (email) {
  //       await this.emailService.sendEmail(
  //         email,
  //         'Your OTP Code',
  //         `Your OTP code is ${otp}. It is valid for 15 minutes.`,
  //       );
  //       customer.otp = otp;
  //       customer.otpExpiresAt = expiresAt;
  //       await customer.save();

  //       return otp;
  //     }
  //   } else {
  //     return false;
  //   }
  // }

  async sendOtp(phone?: number, email?: string): Promise<{ otp: number }> {
    const otp = 1234; // Or use a random generator
    //const otp = Math.floor(1000 + Math.random() * 9000); // generate 4-digit OTP
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes validity

    if (phone) {
      const customer = await this.findOneByPhone(phone);
      if (customer) {
        customer.otp = otp;
        customer.otpExpiresAt = expiresAt;
        await customer.save();
      }
      //  const smsRes = await this.sendSmsOtp(otp, phone, 'FL-OTP-Set-password');
      return { otp };
    }

    if (email) {
      const customer = await this.findOneByEmail(email);
      if (customer) {
        customer.otp = otp;
        customer.otpExpiresAt = expiresAt;
        await customer.save();
      }

      await this.emailService.sendEmail(
        email,
        'Your OTP Code',
        `Your OTP code is ${otp}. It is valid for 15 minutes.`,
      );

      return { otp };
    }

    throw new BadRequestException('Phone or email is required for OTP');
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
      throw new BadRequestException('Failed to send SMS OTP');
    }
  }

  // async verifyOtp(request: any, phone?: number, email?: string, otp?: number) {
  //   let customer: Rider | null;
  //   if (phone) {
  //     customer = await this.findOneByPhone(phone);
  //   } else if (email) {
  //     customer = await this.findOneByEmail(email);
  //   }
  //   if (!customer) {
  //     return 'NOT_EXIST';
  //   }
  //   if (customer.otp == otp && Date.now() > customer.otpExpiresAt.getTime()) {
  //     customer.otp = null;
  //     customer.otpExpiresAt = null;
  //     customer.no_of_tries = 0;
  //     await customer.save();
  //     return 'OTP_EXPIRED';
  //   }
  //   if (customer.otp !== otp) {
  //     customer.no_of_tries += 1;

  //     if (customer.no_of_tries >= 3) {
  //       customer.otp = null;
  //       customer.otpExpiresAt = null;
  //       customer.no_of_tries = 0;
  //       await customer.save();
  //       return 'LIMIT_REACHED';
  //       // throw new BadRequestException(
  //       // 'Maximum OTP attempts reached. Please resend OTP.',
  //       //);
  //     } else {
  //       await customer.save();
  //       return 'INVALID_OTP';
  //     }
  //   }
  //   if (customer.otp == otp) {
  //     customer.otp = null;
  //     customer.otpExpiresAt = null;
  //     customer.no_of_tries = 0;
  //     let upc = await customer.save();

  //     if (request.body.api_type == 'update_password') {
  //       return 'OTP_VERIFIED';
  //     }
  //     request.user = upc;
  //     request.body.type = 'rider';
  //     let rider = await this.authService.login(request);
  //     rider.access_token = request.user.token;
  //     return rider;
  //   }

  //   return 'faliure';
  //   //let token=await this.authService.login(request);
  //   //return { _id: customer._id, phone: customer.phone, email: customer.email, access_token:token };
  // }

  // async verifyOtp(
  //   request: any,
  //   phone?: number,
  //   email?: string,
  //   otp?: number,
  //   deviceId?: string,
  // ) {
  //   let rider: Rider | null;

  //   if (phone) {
  //     rider = await this.findOneByPhone(phone);
  //   } else if (email) {
  //     rider = await this.findOneByEmail(email);
  //   }

  //   if (!rider) {
  //     return 'NOT_EXIST';
  //   }

  //   // Check if the rider account is deactivated (you might have that check here)
  //   if (rider.isDeleted === true) {
  //     return 'ACCOUNT_DEACTIVATED';
  //   }

  //   // If OTP is expired
  //   if (rider.otp == otp && Date.now() > rider.otpExpiresAt.getTime()) {
  //     rider.otp = null;
  //     rider.otpExpiresAt = null;
  //     rider.no_of_tries = 0;
  //     await rider.save();
  //     return 'OTP_EXPIRED';
  //   }

  //   // Handle invalid OTP case
  //   if (rider.otp !== otp) {
  //     rider.no_of_tries += 1;
  //     if (rider.no_of_tries >= 3) {
  //       rider.otp = null;
  //       rider.otpExpiresAt = null;
  //       rider.no_of_tries = 0;
  //       await rider.save();
  //       return 'LIMIT_REACHED';
  //     } else {
  //       await rider.save();
  //       return 'INVALID_OTP';
  //     }
  //   }

  //   // If OTP is correct
  //   if (rider.otp == otp) {
  //     rider.otp = null;
  //     rider.otpExpiresAt = null;
  //     rider.no_of_tries = 0;

  //     // If device_id is different, log out from previous device
  //     if (rider.device_id !== deviceId) {
  //       // Log out from the previous device by clearing old session or token (you can define this logic as per your needs)

  //       if (rider.device_id && rider.device_id !== deviceId) {
  //         rider.device_id = null;
  //       }
  //       // Update the device_id with the new one
  //       rider.device_id = deviceId;
  //       await rider.save();
  //     }

  //     // If updating password
  //     if (request.body.api_type == 'update_password') {
  //       return 'OTP_VERIFIED';
  //     }

  //     request.user = rider;
  //     request.body.type = 'rider';
  //     let riderData = await this.authService.login(request);
  //     riderData.access_token = request.user.token;

  //     return riderData;
  //   }

  //   return 'failure';
  // }
  // async verifyOtp(
  //   request: any,
  //   phone?: number,
  //   email?: string,
  //   otp?: number,
  //   deviceId?: string,
  // ) {
  //   const type = 'rider'; // statically defined

  //   let rider: Rider | null = null;

  //   if (phone) {
  //     rider = await this.findOneByPhone(phone);
  //   } else if (email) {
  //     rider = await this.findOneByEmail(email);
  //   }
  //   // ✅ CASE 1: If rider exists , allow login
  //   if (rider) {
  //     request.user = rider;
  //     request.body.type = type;

  //     const user = await this.authService.login(request);
  //     user.access_token = request.user.token;
  //     return user;
  //   }
  //   // ✅ CASE 2: Rider doesn't exist or not verified — check OTP
  //   const tempOtp = await this.tempOtpModel.findOne({
  //     ...(phone && { phone }),
  //     ...(email && !phone && { email }),
  //     type,
  //   });

  //   if (!tempOtp) return 'OTP_NOT_FOUND';

  //   if (Date.now() > tempOtp.otpExpiresAt.getTime()) {
  //     await this.tempOtpModel.deleteOne({
  //       ...(phone && { phone }),
  //       ...(email && !phone && { email }),
  //       type,
  //     });
  //     return 'OTP_EXPIRED';
  //   }

  //   if (tempOtp.otp !== otp) {
  //     if (rider) {
  //       rider.no_of_tries += 1;
  //       if (rider.no_of_tries >= 3) {
  //         await this.tempOtpModel.deleteOne({
  //           ...(phone && { phone }),
  //           ...(email && !phone && { email }),
  //           type,
  //         });
  //         rider.otp = null;
  //         rider.otpExpiresAt = null;
  //         rider.no_of_tries = 0;
  //         await rider.save();
  //         return 'LIMIT_REACHED';
  //       }
  //       await rider.save();
  //     }
  //     return 'INVALID_OTP';
  //   }

  //   if (!rider) {
  //     // ✅ NEW: Encrypt password if passed in request
  //     let encryptedPassword = '';
  //     if (tempOtp.password) {
  //       // ✅ NEW: Use password from tempOtp if available
  //       encryptedPassword = tempOtp.password;
  //     }

  //     const newRider = new this.riderModel({
  //       phone: tempOtp.phone ?? null,
  //       email: tempOtp.email ?? null,
  //       password: encryptedPassword ?? null, // ✅ Save password here
  //       no_of_tries: 0,
  //       isDeleted: false,
  //       isVerified: true,
  //       device_id: deviceId ?? null,
  //     });
  //     rider = await newRider.save();
  //   } else {
  //     rider.otp = null;
  //     rider.otpExpiresAt = null;
  //     rider.no_of_tries = 0;
  //     rider.isVerified = true;

  //     if (deviceId) {
  //       if (rider.device_id && rider.device_id !== deviceId) {
  //         rider.device_id = null;
  //       }
  //       rider.device_id = deviceId;
  //     }

  //     await rider.save();
  //   }

  //   await this.tempOtpModel.deleteOne({
  //     ...(phone && { phone }),
  //     ...(email && !phone && { email }),
  //     type,
  //   });

  //   if (request.body.api_type === 'update_password') {
  //     return 'OTP_VERIFIED';
  //   }

  //   request.user = rider;
  //   request.body.type = type;

  //   const user = await this.authService.login(request);
  //   user.access_token = request.user.token;

  //   return user;
  // }

  async verifyOtp(
    request: any,
    phone?: number,
    email?: string,
    otp?: number,
    deviceId?: string,
  ) {
    const type = 'rider';
    let rider: Rider | null = null;

    if (phone) {
      rider = await this.findOneByPhone(phone);
    } else if (email) {
      rider = await this.findOneByEmail(email);
    }

    // ✅ CASE 1: Rider exists
    if (rider) {
      console.log(rider, ' this is the otp data');

      // 🔐 Check if not verified, then validate OTP
      if (!rider.isVerified) {
        console.log('Rider not verified, checking OTP...');
        console.log(
          'Stored OTP:',
          rider.otp,
          'Provided OTP:',
          otp,
          'Match:',
          rider.otp === otp,
        );

        if (!rider.otp || rider.otp !== otp) {
          console.log('OTP mismatch detected');
          rider.no_of_tries += 1;
          if (rider.no_of_tries >= 3) {
            rider.otp = null;
            rider.otpExpiresAt = null;
            rider.no_of_tries = 0;
            await rider.save();
            return 'LIMIT_REACHED';
          }
          await rider.save();
          return rider.otp && rider.otp !== otp ? 'WRONG_OTP' : 'INVALID_OTP';
        }

        if (Date.now() > new Date(rider.otpExpiresAt).getTime()) {
          console.log('OTP expired');
          rider.otp = null;
          rider.otpExpiresAt = null;
          rider.no_of_tries = 0;
          await rider.save();
          return 'OTP_EXPIRED';
        }

        console.log('OTP verified successfully');
        // ✅ OTP valid, mark verified
        rider.otp = null;
        rider.otpExpiresAt = null;
        rider.no_of_tries = 0;
        rider.isVerified = true;

        // ✅ Save device ID for newly verified user
        if (deviceId) {
          if (rider.device_id && rider.device_id !== deviceId) {
            rider.device_id = null;
          }
          rider.device_id = deviceId;
        }

        await rider.save();

        if (request.body.api_type === 'update_password') {
          return 'OTP_VERIFIED';
        }

        request.user = rider;
        request.body.type = type;

        const user = await this.authService.login(request);
        user.access_token = request.user.token;
        return user;
      } else {
        // User is already verified, just update device and login
        console.log('Rider already verified, proceeding with login');

        if (deviceId) {
          if (rider.device_id && rider.device_id !== deviceId) {
            rider.device_id = null;
          }
          rider.device_id = deviceId;
        }

        await rider.save();

        if (request.body.api_type === 'update_password') {
          return 'OTP_VERIFIED';
        }
        if (rider.otp !== otp) {
          return 'INVALID_OTP';
        }

        request.user = rider;
        request.body.type = type;

        const user = await this.authService.login(request);
        user.access_token = request.user.token;
        return user;
      }
    }

    // ✅ CASE 2: New rider — check OTP in tempOtpModel
    const tempOtp = await this.tempOtpModel.findOne({
      ...(phone && { phone }),
      ...(email && !phone && { email }),
      type,
    });

    if (!tempOtp) return 'OTP_NOT_FOUND';

    if (Date.now() > tempOtp.otpExpiresAt.getTime()) {
      await this.tempOtpModel.deleteOne({
        ...(phone && { phone }),
        ...(email && !phone && { email }),
        type,
      });
      return 'OTP_EXPIRED';
    }

    if (tempOtp.otp !== otp) return 'INVALID_OTP';

    // ✅ Create new rider
    let encryptedPassword = '';
    if (tempOtp.password) {
      encryptedPassword = tempOtp.password;
    }

    const newRider = new this.riderModel({
      phone: tempOtp.phone ?? null,
      email: tempOtp.email ?? null,
      password: encryptedPassword ?? null,
      no_of_tries: 0,
      isDeleted: false,
      isVerified: true,
      device_id: deviceId ?? null,
    });

    rider = await newRider.save();

    await this.tempOtpModel.deleteOne({
      ...(phone && { phone }),
      ...(email && !phone && { email }),
      type,
    });

    if (request.body.api_type === 'update_password') {
      return 'OTP_VERIFIED';
    }

    request.user = rider;
    request.body.type = type;

    const user = await this.authService.login(request);
    user.access_token = request.user.token;

    return user;
  }

  // async updatePassword(newPassword, confirmPassword, email) {
  //   let customer = await this.findOneByEmail(email);
  //   if (!customer) {
  //     return 'NOT_EXIST';
  //   } else {
  //     let decryptedPassword = await decryptPassword(
  //       customer.password,
  //       newPassword,
  //     );
  //     if (decryptedPassword == newPassword) {
  //       return 'OLD_PASSWORD';
  //     }
  //     let encPassword = await encryptPassword(newPassword);
  //     if (encPassword) {
  //       customer.password = encPassword;
  //       await customer.save();
  //       return 'PASSWORD_UPDATED';
  //     }
  //   }
  // }
  async updatePassword(
    newPassword: string,
    confirmPassword: string,
    email: string,
    old_password: string,
  ) {
    const customer = await this.findOneByEmail(email);
    if (!customer) {
      return 'NOT_EXIST';
    }

    if (old_password) {
      try {
        const decryptedPassword = await decryptPassword(customer.password, '');

        console.log({ decryptedPassword, old_password });

        if (String(decryptedPassword) !== String(old_password)) {
          return 'Mismatch_old_password';
        }

        if (String(old_password) === String(newPassword)) {
          return 'OLD_PASSWORD';
        }
      } catch (error) {
        return 'Mismatch_old_password';
      }
    }

    const encPassword = await encryptPassword(newPassword);
    customer.password = encPassword;
    await customer.save();

    return {
      status: 'PASSWORD_UPDATED',
      data: customer,
    };
  }

  async uploadDocumentFile(
    riderId: string,
    documentType: string,
    fileType: 'front' | 'back' | 'single',
    file: Express.Multer.File,
  ) {
    const rider = await this.riderModel.findById(riderId).exec();

    if (!rider) {
      throw new NotFoundException(`Rider with ID ${riderId} not found`);
    }

    if (
      ![
        'vehicleRegistration',
        'drivingLicense',
        'aadhaar',
        'panCard',
        'registrationCertificate',
        'vehicleInsurance',
        'policeClearance',
      ].includes(documentType)
    ) {
      throw new BadRequestException('Invalid document type');
    }

    if (fileType === 'front') {
      rider.documents[documentType] = {
        ...rider.documents[documentType],
        frontImage: file.buffer.toString('base64'),
        uploadedAt: new Date(),
      };
    } else if (fileType === 'back') {
      rider.documents[documentType] = {
        ...rider.documents[documentType],
        backImage: file.buffer.toString('base64'),
        uploadedAt: new Date(),
      };
    } else if (fileType === 'single') {
      rider.documents[documentType] = {
        singleImage: file.buffer.toString('base64'),
        uploadedAt: new Date(),
      };
    }
    await rider.save();
    return { message: 'Document uploaded successfully' };
  }
  // async online(rider_id, is_online) {
  //   let data = await this.riderModel.findOneAndUpdate(
  //     { _id: new mongoose.Types.ObjectId(rider_id) },
  //     {
  //       $set: { is_online: is_online },
  //     },
  //     { new: true },
  //   );
  //   return data;
  // }
  async online(rider_id: string, is_online: boolean) {
    return await this.riderModel.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(rider_id) },
      { $set: { is_online: is_online } },
      { new: true },
    );
  }
  async AllOrders() {
    return 'okk';
  }
  async getAvailaleRiders() {
    return await this.riderModel.find({
      is_deleted: false,
      is_online: true,
      availability_status: 'available',
    });
  }
  // async updateProfile(riderProfileDto, rider_id) {
  //   let user = await this.riderModel.findOne({
  //     $and: [
  //       { email: { $ne: null } }, // Exclude null
  //       { email: { $ne: '' } }, // Exclude empty string
  //       { email: riderProfileDto.email }, // Match the given email
  //     ],
  //     _id: { $ne: rider_id },
  //   });
  //   if (user) {
  //     return 'EMAIL_EXIST';
  //   }
  //   user = await this.riderModel.findOne({
  //     $and: [
  //       { phone: { $ne: null } }, // Exclude null
  //       { phone: { $ne: '' } }, // Exclude empty string
  //       { phone: riderProfileDto.phone }, // Match the given phone
  //     ],
  //     _id: { $ne: rider_id },
  //   });
  //   if (user) {
  //     console.log(user);
  //     return 'PHONE_EXIST';
  //   }
  //   return await this.riderModel.findOneAndUpdate(
  //     { _id: new mongoose.Types.ObjectId(rider_id) },
  //     { $set: riderProfileDto },
  //     { new: true },
  //   );
  // }
  async updateProfile(riderProfileDto, rider_id) {
    // Check if email is provided and not empty
    if (riderProfileDto.email && riderProfileDto.email.trim() !== '') {
      const emailExists = await this.riderModel.findOne({
        $and: [
          { email: { $ne: null } },
          { email: { $ne: '' } },
          { email: riderProfileDto.email },
        ],
        _id: { $ne: rider_id },
      });

      if (emailExists) {
        return 'EMAIL_EXIST';
      }
    } else {
      // If email not provided, set to null
      riderProfileDto.email = null;
    }

    // Check if phone is provided and not empty
    if (
      riderProfileDto.phone &&
      riderProfileDto.phone.toString().trim() !== ''
    ) {
      const phoneExists = await this.riderModel.findOne({
        $and: [
          { phone: { $ne: null } },
          { phone: { $ne: '' } },
          { phone: riderProfileDto.phone },
        ],
        _id: { $ne: rider_id },
      });

      if (phoneExists) {
        return 'PHONE_EXIST';
      }
    } else {
      riderProfileDto.phone = null;
    }

    // Proceed with the update
    return await this.riderModel.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(rider_id) },
      { $set: riderProfileDto },
      { new: true },
    );
  }

  async updateLocation(rider_id, data) {
    const objectId = new mongoose.Types.ObjectId(rider_id);

    await this.riderModel.findByIdAndUpdate(objectId, { $set: data });
    const updated = await this.riderModel.findById(objectId);

    return updated;
  }

  async updateRiderAvailability(riderAvailabilityDto, rider_id) {
    return await this.riderModel.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(rider_id),
      },
      {
        $set: { ...riderAvailabilityDto },
      },
      {
        new: true,
      },
    );
  }

  // This method checks if the document is approved and not expired   and this is created by Shivendra
  private isApprovedAndValid(doc: any): boolean {
    if (!doc) return false;
    if (doc.status !== 'approved') return false;
    if (doc.expiry_date && new Date(doc.expiry_date) <= new Date())
      return false;
    return true;
  }

  private areAllRequiredDocsValid(rider: any): boolean {
    const checks = [
      this.isApprovedAndValid(rider.vehicle_info),
      this.isApprovedAndValid(rider.aadhar),
      this.isApprovedAndValid(rider.vehicle_license),
      this.isApprovedAndValid(rider.rc),
      this.isApprovedAndValid(rider.pan),
      this.isApprovedAndValid(rider.vehicle_insurance),
      // this.isApprovedAndValid(rider.pcc),
      this.isApprovedAndValid(rider.bank_detail),
    ];
    return checks.every(Boolean);
  }

  private getFilteredApprovedDocs(rider: any) {
    const result: any = {};

    if (rider.vehicle_type && rider.vehicle_number) {
      result.vehicle_type = rider.vehicle_type;
      result.vehicle_number = rider.vehicle_number;
    }

    if (this.isApprovedAndValid(rider.vehicle_info))
      result.vehicle_info = rider.vehicle_info;
    if (this.isApprovedAndValid(rider.vehicle_license))
      result.vehicle_license = rider.vehicle_license;
    if (this.isApprovedAndValid(rider.rc)) result.rc = rider.rc;
    if (this.isApprovedAndValid(rider.aadhar)) result.aadhar = rider.aadhar;
    if (this.isApprovedAndValid(rider.pan)) result.pan = rider.pan;
    if (this.isApprovedAndValid(rider.vehicle_insurance))
      result.vehicle_insurance = rider.vehicle_insurance;
    // if (this.isApprovedAndValid(rider.pcc)) result.pcc = rider.pcc;
    if (this.isApprovedAndValid(rider.bank_detail))
      result.bank_detail = rider.bank_detail;

    return result;
  }

  async checkDeviceId(rider_id: string, device_id: string) {
    const rider = await this.riderModel
      .findOne({ _id: new mongoose.Types.ObjectId(rider_id) })
      .lean();

    if (!rider || rider.device_id !== device_id) {
      return {
        status: 'failure',
        message: 'Device ID mismatch or rider not found',
      };
    }

    // Update the rider's online status or other fields if needed
    await this.riderModel.updateOne(
      { _id: new mongoose.Types.ObjectId(rider_id) },
      { is_online: true },
    );

    // Check if all documents are valid
    const allDocsValid = this.areAllRequiredDocsValid(rider);

    // Update the profile completion status
    await this.riderModel.updateOne(
      { _id: new mongoose.Types.ObjectId(rider_id) },
      { is_profile_completed: allDocsValid },
    );

    // Prepare the response data (including rider info)
    const riderInfo = {
      rider_id: rider._id.toString(), // Ensure it's converted to string
      device_id: rider.device_id,
    };

    if (!allDocsValid) {
      return {
        status: 'failure',
        message: 'Some documents are missing, not approved, or expired',
        rider_info: riderInfo,
      };
    }

    return {
      status: 'success',
      message: 'All documents approved and valid',
      data: this.getFilteredApprovedDocs(rider),
      rider_info: riderInfo,
    };
  }

  // 👉 [FINAL FIXED LOGOUT FUNCTION START]
  async logout(rider: any) {
    try {
      const riderDoc = await this.riderModel.findById(rider.id); // 👈 fetch from DB

      if (!riderDoc) {
        console.log('Rider not found');
        return {
          statusCode: 404,
          status: 'error',
          message: 'Rider not found',
        };
      }

      // console.log('Before logout:', {
      //   rider_id: riderDoc._id,
      //   device_id: riderDoc.device_id,
      //   fcm_token: riderDoc.fcm_token,
      // });

      // Clear session info
      riderDoc.device_id = null;
      riderDoc.fcm_token = null;
      // riderDoc.token = null; // Optional
      await riderDoc.save();

      // console.log('After logout:', {
      //   rider_id: riderDoc._id,
      //   device_id: riderDoc.device_id,
      //   fcm_token: riderDoc.fcm_token,
      // });

      return {
        statusCode: 200,
        status: 'success',
        message: 'Logged out successfully',
      };
    } catch (error) {
      console.error('Logout failed:', error);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Logout failed',
      };
    }
  }
  // 👉 [FINAL FIXED LOGOUT FUNCTION END]
  async changeRiderStatus(statusDto: UpdateRiderStatusDto) {
    const {
      rider_id,
      is_blocked,
      blocked_reason,
      is_suspended,
      suspended_reason,
      suspended_until,
    } = statusDto;

    const rider = await this.riderModel.findById(rider_id);
    if (!rider) {
      return {
        statusCode: 404,
        status: 'failure',
        message: 'Rider not found',
        data: null,
      };
    }

    let emailSubject = '';
    let emailHtmlMessage = '';
    let notificationType:
      | 'blocked'
      | 'unblocked'
      | 'suspended'
      | 'unsuspended'
      | null = null;
    let notificationReason: string | undefined;
    let notificationUntil: Date | undefined;

    // ✅ Handle Block
    if (typeof is_blocked === 'boolean') {
      rider.is_blocked = is_blocked;

      if (is_blocked) {
        if (!blocked_reason) {
          return {
            statusCode: 400,
            status: 'failure',
            message: 'Blocked reason is required when blocking a rider',
            data: null,
          };
        }

        rider.blocked_reason = blocked_reason;
        // rider.device_id = null;
        // rider.fcm_token = null;

        notificationType = 'blocked';
        notificationReason = blocked_reason;

        emailSubject = 'Your account has been blocked';
        emailHtmlMessage = `
        <div style="font-family: Arial, sans-serif; color: #333;">
          <p>Dear <strong>${rider.name}</strong>,</p>
          <p>Your rider account has been <span style="color: red;"><strong>blocked</strong></span> for the following reason:</p>
          <blockquote style="border-left: 4px solid #e74c3c; padding-left: 15px; margin: 15px 0;">
            ${blocked_reason}
          </blockquote>
          <p>Please contact our support team if you need more information.</p>
          <p>Regards,<br/>Support Team</p>
        </div>`;
      } else {
        rider.blocked_reason = null;

        notificationType = 'unblocked';

        emailSubject = 'Your account has been unblocked';
        emailHtmlMessage = `
        <div style="font-family: Arial, sans-serif; color: #333;">
          <p>Dear <strong>${rider.name}</strong>,</p>
          <p>Your rider account has been <span style="color: green;"><strong>unblocked</strong></span> and is now active again.</p>
          <p>You may now continue using our platform.</p>
          <p>Regards,<br/>Support Team</p>
        </div>`;
      }
    }

    // ✅ Handle Suspend
    if (typeof is_suspended === 'boolean') {
      rider.is_suspended = is_suspended;

      if (is_suspended) {
        if (!suspended_reason) {
          return {
            statusCode: 400,
            status: 'failure',
            message: 'Suspended reason is required when suspending a rider',
            data: null,
          };
        }

        rider.suspended_reason = suspended_reason;
        rider.suspended_until = suspended_until
          ? new Date(suspended_until)
          : null;

        // rider.device_id = null;
        // rider.fcm_token = null;

        if (!notificationType) {
          notificationType = 'suspended';
          notificationReason = suspended_reason;
          notificationUntil = rider.suspended_until;
        }

        if (!emailSubject) {
          emailSubject = 'Your account has been suspended';
          emailHtmlMessage = `
          <div style="font-family: Arial, sans-serif; color: #333;">
            <p>Dear <strong>${rider.name}</strong>,</p>
            <p>Your rider account has been <span style="color: orange;"><strong>suspended</strong></span> until <strong>${rider.suspended_until?.toDateString()}</strong> for the following reason:</p>
            <blockquote style="border-left: 4px solid #f39c12; padding-left: 15px; margin: 15px 0;">
              ${suspended_reason}
            </blockquote>
            <p>Please contact our support team if you have any questions.</p>
            <p>Regards,<br/>Support Team</p>
          </div>`;
        }
      } else {
        rider.suspended_reason = null;
        rider.suspended_until = null;

        // rider.device_id = null;
        // rider.fcm_token = null;

        if (!notificationType) notificationType = 'unsuspended';

        if (!emailSubject) {
          emailSubject = 'Your account has been unsuspended';
          emailHtmlMessage = `
          <div style="font-family: Arial, sans-serif; color: #333;">
            <p>Dear <strong>${rider.name}</strong>,</p>
            <p>Your rider account has been <span style="color: green;"><strong>unsuspended</strong></span> and is now active again.</p>
            <p>You may resume your delivery operations.</p>
            <p>Regards,<br/>Support Team</p>
          </div>`;
        }
      }
    }

    await rider.save();

    // ✅ Send Email
    if (emailSubject && emailHtmlMessage && rider.email) {
      try {
        await this.emailService.sendMailAccountBlockSuspended({
          to: rider.email,
          subject: emailSubject,
          body: emailHtmlMessage,
          isHtml: true,
        });
      } catch (error) {
        console.error('Email send failed:', error);
      }
    }

    // ✅ Send Notification if FCM token exists
    if (rider.fcm_token && notificationType) {
      const riderData = rider.toObject?.() || rider;

      const notificationPayload = {
        token: rider.fcm_token,
        notification: {
          title: `🚨 Account ${notificationType.charAt(0).toUpperCase() + notificationType.slice(1)}`,
          body: notificationReason
            ? `Your rider account has been ${notificationType}.\nReason: ${notificationReason}`
            : `Your rider account has been ${notificationType}.`,
        },
        data: {
          route: 'riderBlockSuspend',
          notification_data: JSON.stringify({
            type: notificationType,
            reason: notificationReason || '',
            suspended_until: notificationUntil?.toISOString() || '',
            rider: riderData,
          }),
        },
      };

      try {
        await this.firebaseRider.messaging().send(notificationPayload);
        console.log(`✅ Rider ${notificationType} notification sent`);
      } catch (err) {
        console.error(
          '❌ Failed to send rider status notification:',
          err.message,
        );
      }
    }

    return {
      statusCode: 200,
      status: 'success',
      message: 'Rider status updated successfully',
      data: rider,
    };
  }
}
