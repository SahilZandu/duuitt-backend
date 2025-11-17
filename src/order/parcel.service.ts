import {
  Injectable,
  Inject,
  BadRequestException,
  forwardRef,
  HttpException,
  HttpStatus,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { UpdateParcelDto } from './dto/update-parcel.dto';
import { Order } from './schema/order.schema';
import { Customer } from 'src/customer/schemas/customer.schema';
import { Rider } from 'src/riders/entities/rider.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model, Types } from 'mongoose';
import { getDistance } from 'src/common/utilities/locationService';
import { _500_error } from 'src/common/utilities/500';
import { RidersService } from 'src/riders/riders.service';
import { RiderAvailableDto } from 'src/riders/dto/rider-availability.dto';
import { generateNumericOtp } from 'src/common/utilities/generateOtp';
import { CommonService } from './common.service';
import { LocationGateway } from 'src/common/utilities/locationGateway';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { WalletService } from 'src/wallet/wallet.service';
import { FindRiderDto } from './dto/find-rider.dto';
import { TopupService } from 'src/topup/topup.service';
import { CreateParcelDto } from './dto/create-parcel.dto';
import { UpdateWalletDto } from 'src/wallet/dto/wallet.dto';
import { randomBytes } from 'crypto';
import { Wallet, WalletDocument } from 'src/wallet/entities/wallet.schema';
import { Payment, PaymentDocument } from 'src/payment/schemas/payment.schema';
import axios from 'axios';
import { Response } from 'express';
import {
  PaymentOrder,
  PaymentOrderDocument,
} from 'src/payment/schemas/order.schema';
import { lastValueFrom } from 'rxjs';
import { HttpService } from '@nestjs/axios';
import { Restaurant } from 'src/food/restaurant/entities/restaurant.entity';
import { FoodOrder } from 'src/food/food-order/entities/food-order.entity';
import { DishItem } from 'src/food/dish-items/entities/dish-item.entity';
import { Contact, ContactDocument } from 'src/contact/entities/contact.entity';
import { EmailService } from 'src/common/utilities/send_emails';
import PDFDocument from 'pdfkit';
import * as path from 'path';
import { DistanceRate } from 'src/distance-rate/schemas/distance-rate.schema';
import { Review } from 'src/reviews/schemas/review.schema';
import { GoogleMapDirectionLog } from './schema/googlemap-direction-logs.schema';

import * as fs from 'fs';
//const { nanoid } = require('nanoid');
@Injectable()
export class ParcelService {
  // Cache for order rider details to prevent multiple queries within a few seconds
  private orderRiderDetailsCache = new Map<
    string,
    { data: any; timestamp: number }
  >();
  // Track pending queries to prevent duplicate concurrent requests
  private pendingQueries = new Map<string, Promise<any>>();
  private readonly ORDER_RIDER_DETAILS_CACHE_TTL = 3000; // 3 seconds in milliseconds

  constructor(
    @Inject('FIREBASE_CUSTOMER') private readonly firebaseCustomer,
    @Inject('FIREBASE_RIDER') private readonly firebaseRider,
    @InjectModel('Order') private readonly Order: Model<Order>,
    @InjectModel('Customer') private readonly customerModel: Model<Customer>,
    @InjectModel('Rider') private readonly riderModel: Model<Rider>,
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
    @InjectModel(PaymentOrder.name)
    private paymentOrderModel: Model<PaymentOrderDocument>,
    @InjectModel(Wallet.name)
    private readonly walletModel: Model<WalletDocument>,
    private readonly riderService: RidersService,
    private readonly commonService: CommonService,
    private readonly location: LocationGateway,
    private readonly locationGateway: LocationGateway,
    @Inject(forwardRef(() => WalletService))
    private readonly walletService: WalletService,
    private readonly topupService: TopupService,
    // ✅ Add this line:
    private readonly httpService: HttpService,
    @InjectModel('Restaurant')
    private readonly restaurantModel: Model<Restaurant>,
    @InjectModel('DishItem') private readonly dishItemModel: Model<DishItem>,

    @InjectModel('FoodOrder') private readonly foodOrderModel: Model<FoodOrder>,
    @InjectModel(Contact.name) private contactModel: Model<ContactDocument>,
    private readonly emailService: EmailService,
    @InjectModel(DistanceRate.name)
    private readonly distanceRateModel: Model<DistanceRate>,
    @InjectModel(Review.name)
    private readonly reviewModel: Model<Review>,
    @InjectModel(GoogleMapDirectionLog.name)
    private readonly googleMapDirectionLogModel: Model<GoogleMapDirectionLog>,
  ) {}

  ///  Created order
  // async create(createParcelDto: any, request: any) {
  //   try {
  //     const { sender_address, receiver_address, billing_detail, order_type } =
  //       createParcelDto;
  //     const customerId = new mongoose.Types.ObjectId(request.user.id);

  //     // Check if a pending order exists for the same customer and order type
  //     const pendingOrder = await this.Order.findOne({
  //       customer_id: customerId,
  //       status: 'pending',
  //       order_type: order_type,
  //     })
  //       .populate(
  //         'customer_id',
  //         'name email phone current_location profile_pic',
  //       )
  //       .lean();

  //     if (pendingOrder) {
  //       return {
  //         statusCode: 409,
  //         data: pendingOrder,
  //         message: 'A pending order of this type already exists.',
  //         status: 'failure',
  //       };
  //     }

  //     // Calculate distance in km
  //     const distance =
  //       (await this.getRemainingDistence(
  //         sender_address.geo_location.lat,
  //         sender_address.geo_location.lng,
  //         receiver_address.geo_location.lat,
  //         receiver_address.geo_location.lng,
  //       )) / 1000;

  //     // Check if distance exceeds max service range
  //     const maxDistance = parseFloat(
  //       process.env.MAX_DELIVERY_DISTANCE_KM || '30',
  //     );
  //     if (distance > maxDistance) {
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message:
  //           'We currently operate within a 30 kilometer service range. Please ensure the pickup and drop-off locations are within this distance',
  //         status: 'failure',
  //       };
  //     }

  //     // ===============================
  //     // DISTANCE FEE & BILLING LOGIC START HERE
  //     // ===============================

  //     // Fetch distance rate config from DB based on order_type (Ride or Parcel)
  //     const rateConfig = await this.distanceRateModel
  //       .findOne({
  //         distance_rate_type: order_type.toLowerCase(),
  //       })
  //       .lean();

  //     if (!rateConfig) {
  //       return {
  //         statusCode: 400,
  //         data: null,
  //         message: 'Rate configuration not found for this order type',
  //         status: 'failure',
  //       };
  //     }

  //     // Find correct slab for the distance
  //     const slab = rateConfig.slabs.find(
  //       (s) => distance >= s.min_distance && distance <= s.max_distance,
  //     );

  //     let delivery_fee = rateConfig.base_fare || 0;
  //     let distance_fee = 0;
  //     let time_fee = 0;
  //     let wait_fee = 0;
  //     let cancellation_fee = 0;
  //     let gst_percentage = rateConfig.gst_percentage || 0;

  //     // Distance fee from slab
  //     if (slab) {
  //       distance_fee = slab.rate_per_km * distance;
  //     }

  //     // Time fare (if ride/parcel has ride_minutes)
  //     if (rateConfig.time_fare_per_min && createParcelDto.ride_minutes) {
  //       time_fee = rateConfig.time_fare_per_min * createParcelDto.ride_minutes;
  //     }

  //     // Wait fee (capped by wait_max)
  //     if (rateConfig.wait_time_per_min && createParcelDto.wait_minutes) {
  //       const effectiveWait = Math.min(
  //         createParcelDto.wait_minutes,
  //         rateConfig.wait_time_max || 0,
  //       );
  //       wait_fee = rateConfig.wait_time_per_min * effectiveWait;
  //     }

  //     // Cancellation fee (if order cancelled later, handled separately)
  //     if (createParcelDto.is_cancelled) {
  //       cancellation_fee = Math.min(
  //         Math.max(
  //           rateConfig.cancellation_min || 0,
  //           createParcelDto.cancel_reason_fee || 0,
  //         ),
  //         rateConfig.cancellation_max || 0,
  //       );
  //     }

  //     // Night charges check
  //     const now = new Date();
  //     const hours = now.getHours();
  //     const nightStart = Number(rateConfig.night_start);
  //     const nightEnd = Number(rateConfig.night_end);
  //     const isNight = hours >= nightStart || hours < nightEnd;

  //     if (isNight && rateConfig.night_increase_percent) {
  //       const nightIncrease = rateConfig.night_increase_percent;
  //       delivery_fee += (delivery_fee * nightIncrease) / 100;
  //       distance_fee += (distance_fee * nightIncrease) / 100;
  //       time_fee += (time_fee * nightIncrease) / 100;
  //       wait_fee += (wait_fee * nightIncrease) / 100;
  //     }

  //     // ===============================
  //     // DISTANCE FEE & BILLING LOGIC END HERE
  //     // ===============================

  //     // ✅ Platform fee (default to 5, GST default to 18)
  //     const getPlateFormFee = await this.contactModel.findOne({
  //       platform_fees: { $elemMatch: { type: 'rider_parcel' } },
  //     });

  //     let platform_fee = 5; // default
  //     //  let gst = 18; // default

  //     if (getPlateFormFee?.platform_fees?.length) {
  //       const matchedFee = getPlateFormFee.platform_fees.find(
  //         (f) => f.type === 'rider_parcel',
  //       );

  //       if (matchedFee) {
  //         platform_fee =
  //           matchedFee.fee + (matchedFee.fee * matchedFee.gst) / 100;
  //         // platform_fee = Number(matchedFee.fee) || 5;
  //         // gst = Number(matchedFee.gst) || 18;
  //       }
  //     }

  //     const discount = 0;

  //     // Total calculation
  //     let amount =
  //       delivery_fee +
  //       distance_fee +
  //       time_fee +
  //       wait_fee +
  //       cancellation_fee +
  //       platform_fee -
  //       discount;

  //     const gst_fee = (amount * gst_percentage) / 100; // GST applied on subtotal
  //     amount += gst_fee; // Add GST to total amount

  //     // Assign to DTO
  //     createParcelDto.billing_detail = {
  //       delivery_fee: Math.round(delivery_fee),
  //       distance_fee: Math.round(distance_fee),
  //       time_fee: Math.round(time_fee),
  //       wait_fee: Math.round(wait_fee),
  //       cancellation_fee: Math.round(cancellation_fee),
  //       platform_fee,
  //       discount,
  //       gst_fee,
  //     };

  //     createParcelDto.total_amount = Math.round(amount);
  //     createParcelDto.distance = distance;

  //     // Generate unique order ID
  //     createParcelDto.order_id =
  //       'ORD-' +
  //       crypto
  //         .createHash('sha256')
  //         .update(uuidv4() + Date.now().toString())
  //         .digest('hex')
  //         .substring(0, 16);

  //     // Save order
  //     const order = await new this.Order({
  //       ...createParcelDto,
  //       customer_id: customerId,
  //     }).save();

  //     // Fetch saved order with customer details
  //     const parcel = await this.Order.aggregate([
  //       { $match: { _id: order._id } },
  //       {
  //         $lookup: {
  //           from: 'customers',
  //           localField: 'customer_id',
  //           foreignField: '_id',
  //           as: 'customer',
  //         },
  //       },
  //       { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
  //       {
  //         $project: {
  //           _id: 1,
  //           customer_id: 1,
  //           sender_address: 1,
  //           receiver_address: 1,
  //           billing_detail: 1,
  //           weight: 1,
  //           type: 1,
  //           order_type: 1,
  //           status: 1,
  //           total_amount: 1,
  //           distance: 1,
  //           order_id: 1,
  //           payment_mode: 1,
  //           secure: 1,
  //           createdAt: 1,
  //           currentTimestamp: new Date(),
  //           customer: {
  //             _id: '$customer._id',
  //             name: '$customer.name',
  //             email: '$customer.email',
  //             phone: '$customer.phone',
  //             geo_location: '$customer.current_location',
  //             profile_pic: '$customer.profile_pic',
  //           },
  //         },
  //       },
  //     ]).exec();

  //     const successMessage = `${order_type || 'Order'} created successfully`;
  //     return {
  //       statusCode: 200,
  //       data: parcel.length ? parcel[0] : order,
  //       message:
  //         successMessage.charAt(0).toUpperCase() + successMessage.slice(1),
  //       status: 'success',
  //     };
  //   } catch (error) {
  //     console.error('Order Creation Error:', error);
  //     return {
  //       statusCode: 500,
  //       data: null,
  //       message: 'Internal Server Error',
  //       status: 'failure',
  //     };
  //   }
  // }
  async create(createParcelDto: any, request: any) {
    try {
      const { sender_address, receiver_address, order_type } = createParcelDto;
      const customerId = new mongoose.Types.ObjectId(request.user.id);

      // ==================== NEW CODE START: Parallel DB calls ====================
      const [pendingOrder, rateConfig, getPlateFormFee] = await Promise.all([
        this.Order.findOne({
          customer_id: customerId,
          status: 'pending',
          order_type,
        })
          .populate(
            'customer_id',
            'name email phone current_location profile_pic',
          )
          .lean(),
        this.distanceRateModel
          .findOne({
            distance_rate_type: order_type.toLowerCase(),
          })
          .lean(),
        this.contactModel.findOne({
          platform_fees: { $elemMatch: { type: 'rider_parcel' } },
        }),
      ]);
      // ==================== NEW CODE END ====================

      if (pendingOrder) {
        return {
          statusCode: 409,
          data: pendingOrder,
          message: 'A pending order of this type already exists.',
          status: 'failure',
        };
      }

      if (!rateConfig) {
        return {
          statusCode: 400,
          data: null,
          message: 'Rate configuration not found for this order type',
          status: 'failure',
        };
      }

      // ==================== NEW CODE START: Calculate distance ====================
      const distance =
        (await this.getRemainingDistence(
          sender_address.geo_location.lat,
          sender_address.geo_location.lng,
          receiver_address.geo_location.lat,
          receiver_address.geo_location.lng,
        )) / 1000;

      const getServiceConfig = await this.contactModel
        .findOne()
        .select(
          '_id max_delivery_distance_km min_balance_required max_free_rides',
        )
        .lean()
        .exec();

      const maxDistance = parseFloat(
        String(
          getServiceConfig?.max_delivery_distance_km ??
            process.env.MAX_DELIVERY_DISTANCE_KM ??
            '30',
        ),
      );

      // const maxDistance = parseFloat(
      //   process.env.MAX_DELIVERY_DISTANCE_KM || '30',
      // );
      if (distance > maxDistance) {
        return {
          statusCode: 400,
          data: null,
          message: 'Pickup and drop-off locations must be within 30 km.',
          status: 'failure',
        };
      }
      // ==================== NEW CODE END ====================

      // ==================== NEW CODE START: Generate unique order ID ====================
      createParcelDto.order_id =
        'ORD-' +
        crypto
          .createHash('sha256')
          .update(uuidv4() + Date.now().toString())
          .digest('hex')
          .substring(0, 16);
      // ==================== NEW CODE END ====================

      // ==================== NEW CODE START: Billing calculation ====================
      // Base fees
      let delivery_fee = rateConfig.base_fare || 0;
      let distance_fee = 0;
      let time_fee = 0;
      let wait_fee = 0;
      let cancellation_fee = 0;
      let gst_percentage = rateConfig.gst_percentage || 0;

      const slab = rateConfig.slabs.find(
        (s) => distance >= s.min_distance && distance <= s.max_distance,
      );
      if (slab) distance_fee = slab.rate_per_km * distance;

      if (rateConfig.time_fare_per_min && createParcelDto.ride_minutes) {
        time_fee = rateConfig.time_fare_per_min * createParcelDto.ride_minutes;
      }

      if (rateConfig.wait_time_per_min && createParcelDto.wait_minutes) {
        const effectiveWait = Math.min(
          createParcelDto.wait_minutes,
          rateConfig.wait_time_max || 0,
        );
        wait_fee = rateConfig.wait_time_per_min * effectiveWait;
      }

      if (createParcelDto.is_cancelled) {
        cancellation_fee = Math.min(
          Math.max(
            rateConfig.cancellation_min || 0,
            createParcelDto.cancel_reason_fee || 0,
          ),
          rateConfig.cancellation_max || 0,
        );
      }

      const now = new Date();
      const hours = now.getHours();
      const nightStart = Number(rateConfig.night_start);
      const nightEnd = Number(rateConfig.night_end);
      const isNight = hours >= nightStart || hours < nightEnd;

      if (isNight && rateConfig.night_increase_percent) {
        const nightIncrease = rateConfig.night_increase_percent;
        delivery_fee += (delivery_fee * nightIncrease) / 100;
        distance_fee += (distance_fee * nightIncrease) / 100;
        time_fee += (time_fee * nightIncrease) / 100;
        wait_fee += (wait_fee * nightIncrease) / 100;
      }

      // Platform fee
      let platform_fee = 5; // default
      if (getPlateFormFee?.platform_fees?.length) {
        const matchedFee = getPlateFormFee.platform_fees.find(
          (f) => f.type === 'rider_parcel',
        );
        if (matchedFee)
          platform_fee =
            matchedFee.fee + (matchedFee.fee * matchedFee.gst) / 100;
      }

      const discount = 0;
      let amount =
        delivery_fee +
        distance_fee +
        time_fee +
        wait_fee +
        cancellation_fee +
        platform_fee -
        discount;
      const gst_fee = (amount * gst_percentage) / 100;
      amount += gst_fee;

      createParcelDto.billing_detail = {
        delivery_fee: Math.round(delivery_fee),
        distance_fee: Math.round(distance_fee),
        time_fee: Math.round(time_fee),
        wait_fee: Math.round(wait_fee),
        cancellation_fee: Math.round(cancellation_fee),
        platform_fee,
        discount,
        gst_fee,
      };
      createParcelDto.total_amount = Math.round(amount);
      createParcelDto.distance = distance;
      // ==================== NEW CODE END ====================

      // ==================== NEW CODE START: Save order with correct total_amount ====================
      const order = await new this.Order({
        ...createParcelDto,
        customer_id: customerId,
      }).save();
      // ==================== NEW CODE END ====================

      // ==================== NEW CODE START: Populate customer details ====================
      const parcel = await this.Order.aggregate([
        { $match: { _id: order._id } },
        {
          $lookup: {
            from: 'customers',
            localField: 'customer_id',
            foreignField: '_id',
            as: 'customer',
          },
        },
        { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            customer_id: 1,
            sender_address: 1,
            receiver_address: 1,
            billing_detail: 1,
            weight: 1,
            type: 1,
            order_type: 1,
            status: 1,
            total_amount: 1,
            distance: 1,
            order_id: 1,
            payment_mode: 1,
            secure: 1,
            createdAt: 1,
            currentTimestamp: new Date(),
            customer: {
              _id: '$customer._id',
              name: '$customer.name',
              email: '$customer.email',
              phone: '$customer.phone',
              geo_location: '$customer.current_location',
              profile_pic: '$customer.profile_pic',
            },
          },
        },
      ]).exec();
      // ==================== NEW CODE END ====================

      return {
        statusCode: 200,
        data: parcel.length ? parcel[0] : order,
        message: `${order_type || 'Order'} created successfully`,
        status: 'success',
      };
    } catch (error) {
      console.error('Order Creation Error:', error);
      return {
        statusCode: 500,
        data: null,
        message: 'Internal Server Error',
        status: 'failure',
      };
    }
  }

  // ==================== NEW FUNCTION START: Async billing calculation ====================
  async calculateBillingAsync(
    orderId: any,
    createParcelDto: any,
    rateConfig: any,
    getPlateFormFee: any,
  ) {
    try {
      // Calculate distance (can also cache if needed)
      const distance =
        (await this.getRemainingDistence(
          createParcelDto.sender_address.geo_location.lat,
          createParcelDto.sender_address.geo_location.lng,
          createParcelDto.receiver_address.geo_location.lat,
          createParcelDto.receiver_address.geo_location.lng,
        )) / 1000;

      // Check max distance
      const getServiceConfig = await this.contactModel
        .findOne()
        .select(
          '_id max_delivery_distance_km min_balance_required max_free_rides',
        )
        .lean()
        .exec();

      const maxDistance = parseFloat(
        String(
          getServiceConfig?.max_delivery_distance_km ??
            process.env.MAX_DELIVERY_DISTANCE_KM ??
            '30',
        ),
      );
      // const maxDistance = parseFloat(
      //   process.env.MAX_DELIVERY_DISTANCE_KM || '30',
      // );
      if (distance > maxDistance)
        throw new Error('Distance exceeds max service range');

      // Billing logic
      const slab = rateConfig.slabs.find(
        (s) => distance >= s.min_distance && distance <= s.max_distance,
      );

      let delivery_fee = rateConfig.base_fare || 0;
      let distance_fee = slab ? slab.rate_per_km * distance : 0;
      let time_fee =
        createParcelDto.ride_minutes && rateConfig.time_fare_per_min
          ? rateConfig.time_fare_per_min * createParcelDto.ride_minutes
          : 0;
      let wait_fee = 0;
      if (createParcelDto.wait_minutes && rateConfig.wait_time_per_min) {
        const effectiveWait = Math.min(
          createParcelDto.wait_minutes,
          rateConfig.wait_time_max || 0,
        );
        wait_fee = rateConfig.wait_time_per_min * effectiveWait;
      }
      let cancellation_fee = 0;
      if (createParcelDto.is_cancelled) {
        cancellation_fee = Math.min(
          Math.max(
            rateConfig.cancellation_min || 0,
            createParcelDto.cancel_reason_fee || 0,
          ),
          rateConfig.cancellation_max || 0,
        );
      }

      // Night charges
      const now = new Date();
      const hours = now.getHours();
      const nightStart = Number(rateConfig.night_start);
      const nightEnd = Number(rateConfig.night_end);
      const isNight = hours >= nightStart || hours < nightEnd;
      if (isNight && rateConfig.night_increase_percent) {
        const nightIncrease = rateConfig.night_increase_percent;
        delivery_fee += (delivery_fee * nightIncrease) / 100;
        distance_fee += (distance_fee * nightIncrease) / 100;
        time_fee += (time_fee * nightIncrease) / 100;
        wait_fee += (wait_fee * nightIncrease) / 100;
      }

      // Platform fee
      let platform_fee = 5; // default
      if (getPlateFormFee?.platform_fees?.length) {
        const matchedFee = getPlateFormFee.platform_fees.find(
          (f) => f.type === 'rider_parcel',
        );
        if (matchedFee) {
          platform_fee =
            matchedFee.fee + (matchedFee.fee * matchedFee.gst) / 100;
        }
      }

      const discount = 0;
      const gst_percentage = rateConfig.gst_percentage || 0;

      let amount =
        delivery_fee +
        distance_fee +
        time_fee +
        wait_fee +
        cancellation_fee +
        platform_fee -
        discount;
      const gst_fee = (amount * gst_percentage) / 100;
      amount += gst_fee;

      // Update order with billing info
      await this.Order.findByIdAndUpdate(orderId, {
        $set: {
          billing_detail: {
            delivery_fee: Math.round(delivery_fee),
            distance_fee: Math.round(distance_fee),
            time_fee: Math.round(time_fee),
            wait_fee: Math.round(wait_fee),
            cancellation_fee: Math.round(cancellation_fee),
            platform_fee,
            discount,
            gst_fee,
          },
          total_amount: Math.round(amount),
          distance,
        },
      });
    } catch (error) {
      console.error('Async Billing Calculation Error:', error);
    }
  }
  // ==================== NEW FUNCTION END ====================

  async updateOrderById(id: string, createParcelDto: any, user: any) {
    try {
      const customerId = new mongoose.Types.ObjectId(user.id);

      const existingOrder = await this.Order.findById(id);
      if (!existingOrder) {
        return {
          statusCode: 404,
          data: null,
          message: 'Order not found',
          status: 'failure',
        };
      }
      if (existingOrder.status !== 'pending') {
        return {
          statusCode: 400,
          data: null,
          message: 'Only pending orders details can be updated',
          status: 'failure',
        };
      }

      //  console.log('Existing Order:', existingOrder);

      const distance =
        (await this.getRemainingDistence(
          createParcelDto.sender_address.geo_location.lat,
          createParcelDto.sender_address.geo_location.lng,
          createParcelDto.receiver_address.geo_location.lat,
          createParcelDto.receiver_address.geo_location.lng,
        )) / 1000;

      const getServiceConfig = await this.contactModel
        .findOne()
        .select(
          '_id max_delivery_distance_km min_balance_required max_free_rides',
        )
        .lean()
        .exec();

      const maxDistance = parseFloat(
        String(
          getServiceConfig?.max_delivery_distance_km ??
            process.env.MAX_DELIVERY_DISTANCE_KM ??
            '30',
        ),
      );

      // const maxDistance = parseFloat(
      //   process.env.MAX_DELIVERY_DISTANCE_KM || '30',
      // );
      if (distance > maxDistance) {
        return {
          statusCode: 400,
          data: null,
          message:
            'We currently operate within a 30 kilometer service range. Please ensure the pickup and drop-off locations are within this distance',
          status: 'failure',
        };
      }

      // ===============================
      // DISTANCE FEE & BILLING LOGIC START HERE
      // ===============================

      // Use existingOrder.order_type OR createParcelDto.order_type (fallback to "parcel")
      const order_type =
        createParcelDto.order_type || existingOrder.order_type || 'parcel';

      // Fetch distance rate config from DB based on order_type (Ride or Parcel)
      const rateConfig = await this.distanceRateModel
        .findOne({
          distance_rate_type: order_type.toLowerCase(),
        })
        .lean();

      if (!rateConfig) {
        return {
          statusCode: 400,
          data: null,
          message: 'Rate configuration not found for this order type',
          status: 'failure',
        };
      }

      // Find correct slab for the distance
      const slab = rateConfig.slabs.find(
        (s) => distance >= s.min_distance && distance <= s.max_distance,
      );

      let delivery_fee = rateConfig.base_fare || 0;
      let distance_fee = 0;
      let time_fee = 0;
      let wait_fee = 0;
      let cancellation_fee = 0;
      let gst_percentage = rateConfig.gst_percentage || 0;

      // Distance fee from slab
      if (slab) {
        distance_fee = slab.rate_per_km * distance;
      }

      // Time fare (if ride/parcel has ride_minutes)
      if (rateConfig.time_fare_per_min && createParcelDto.ride_minutes) {
        time_fee = rateConfig.time_fare_per_min * createParcelDto.ride_minutes;
      }

      // Wait fee (capped by wait_max)
      if (rateConfig.wait_time_per_min && createParcelDto.wait_minutes) {
        const effectiveWait = Math.min(
          createParcelDto.wait_minutes,
          rateConfig.wait_time_max || 0,
        );
        wait_fee = rateConfig.wait_time_per_min * effectiveWait;
      }

      // Cancellation fee (if order cancelled later, handled separately)
      if (createParcelDto.is_cancelled) {
        cancellation_fee = Math.min(
          Math.max(
            rateConfig.cancellation_min || 0,
            createParcelDto.cancel_reason_fee || 0,
          ),
          rateConfig.cancellation_max || 0,
        );
      }

      // Night charges check
      const now = new Date();
      const hours = now.getHours();
      const nightStart = Number(rateConfig.night_start);
      const nightEnd = Number(rateConfig.night_end);
      const isNight = hours >= nightStart || hours < nightEnd;

      if (isNight && rateConfig.night_increase_percent) {
        const nightIncrease = rateConfig.night_increase_percent;
        delivery_fee += (delivery_fee * nightIncrease) / 100;
        distance_fee += (distance_fee * nightIncrease) / 100;
        time_fee += (time_fee * nightIncrease) / 100;
        wait_fee += (wait_fee * nightIncrease) / 100;
      }

      // ✅ Platform fee (default 5, GST default 18)
      const getPlateFormFee = await this.contactModel.findOne({
        platform_fees: { $elemMatch: { type: 'rider_parcel' } },
      });

      let platform_fee = 5; // default
      let gst = 18; // default

      if (getPlateFormFee?.platform_fees?.length) {
        const matchedFee = getPlateFormFee.platform_fees.find(
          (f) => f.type === 'rider_parcel',
        );

        if (matchedFee) {
          platform_fee =
            matchedFee.fee + (matchedFee.fee * matchedFee.gst) / 100;
          // platform_fee = Number(matchedFee.fee) || 5;
          // gst = Number(matchedFee.gst) || 18;
        }
      }

      const discount = 0;

      // Final billing amount
      let amount =
        delivery_fee +
        distance_fee +
        time_fee +
        wait_fee +
        cancellation_fee +
        platform_fee -
        discount;

      const gst_fee = (amount * gst_percentage) / 100;
      amount += gst_fee;

      createParcelDto.billing_detail = {
        delivery_fee: Math.round(delivery_fee),
        distance_fee: Math.round(distance_fee),
        time_fee: Math.round(time_fee),
        wait_fee: Math.round(wait_fee),
        cancellation_fee: Math.round(cancellation_fee),
        platform_fee,
        discount,
        gst_fee,
      };

      createParcelDto.total_amount = Math.round(amount);
      createParcelDto.distance = distance;

      // ===============================
      // DISTANCE FEE & BILLING LOGIC END HERE
      // ===============================

      const updatedOrder = await this.Order.findByIdAndUpdate(
        id,
        {
          ...createParcelDto,
          customer_id: customerId,
        },
        { new: true },
      );

      return {
        statusCode: 200,
        data: updatedOrder,
        message: 'Order updated successfully',
        status: 'success',
      };
    } catch (error) {
      console.error('Update Order Error:', error);
      return {
        statusCode: 500,
        data: null,
        message: 'Internal Server Error',
        status: 'failure',
      };
    }
  }

  /// end here

  findAll() {
    return `This action returns all parcel`;
  }

  async findOne(id: string, customer_id) {
    return await this.Order.findById({
      _id: new mongoose.Types.ObjectId(id),
      id: customer_id,
    });
  }

  async update(parcel_id, data, userPayload) {
    // console.log('📦 Inside update() - JWT user payload:', userPayload); // 🔍 Log user
    const customer_id = userPayload.sub;
    const customerPhone = userPayload.phone;
    // const otp1 = 1234; //generateNumericOtp(4);
    //const otp2 = 1234; //generateNumericOtp(4);

    const otp1 = Math.floor(1000 + Math.random() * 9000); // generate 4-digit OTP
    const otp2 = Math.floor(1000 + Math.random() * 9000); // generate 4-digit OTP

    // console.log('Step 1: Generated OTPs:', otp1, otp2);

    const query = {
      _id: new mongoose.Types.ObjectId(parcel_id),
      customer_id: new mongoose.Types.ObjectId(customer_id),
    };
    // Fetch customer phone
    // const customerId = new mongoose.Types.ObjectId(customer_id);
    // // console.log('cusotmer', customer_id);
    // const getCustomerPhone = await this.customerModel
    //   .findById(customerId)
    //   .select('_id phone')
    //   .lean();

    // // customer phone
    // if (getCustomerPhone?.phone) {
    //   await this.sendSmsOtp(otp1, String(getCustomerPhone.phone));
    // }

    // console.log('customer', getCustomerPhone);

    // Fetch order info
    // const findDropCustomerPhone = await this.Order.findOne(query)
    //   .select('_id customer_id receiver_address.phone')
    //   .lean();

    // // Receiver phone
    // if (findDropCustomerPhone?.receiver_address?.phone) {
    //   await this.sendSmsOtp(
    //     otp2,
    //     String(findDropCustomerPhone.receiver_address.phone),
    //   );
    // }

    //  console.log('findDropCustomerPhone', findDropCustomerPhone);

    const updateData = {
      $set: {
        status: 'find-rider',
        payment_mode: data.payment_mode,
        parcel_otp: {
          sender_otp: otp1,
          receiver_otp: otp2,
        },
      },
    };

    const options = { new: true };

    const updatedOrder = await this.Order.findOneAndUpdate(
      query,
      updateData,
      options,
    );
    //  console.log('Step 2: Updated Order:', updatedOrder);

    if (!updatedOrder) {
      // console.log('❌ Order update failed or not found');
      return null;
    }

    //  console.log('Step 5: Returning updated order');
    return updatedOrder;
  }

  async sendSmsOtp(otp: number, mobile: string) {
    try {
      const key = process.env.SMS_API_KEY;
      const mob = `+91${mobile}`;

      const url = `https://2factor.in/API/V1/${key}/SMS/${mob}/${otp}/Login_OTP`;
      const response = await lastValueFrom(this.httpService.get<any>(url));

      return response.data;
    } catch (error) {
      console.error('SMS OTP send error:', error.message);
      throw new BadRequestException('Failed to send SMS OTP');
    }
  }
  remove(id: number) {
    return `This action removes a #${id} parcel`;
  }
  async detail(id, request) {
    return await this.Order.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(id),
          customer_id: new mongoose.Types.ObjectId(request.user.id),
        },
      },
      {
        $lookup: {
          from: 'parcelorders',
          localField: '_id',
          foreignField: 'parcel_id',
          as: 'relatedOrders',
        },
      },
    ]).exec();
  }

  // async ParcelsOfUser(id, type, order_type, limit: number = 10) {
  //   let match: { [key: string]: any } = {};
  //   const isAll = order_type === 'all';

  //   if (type === 'customer') {
  //     if (!isAll) {
  //       match.customer_id = new mongoose.Types.ObjectId(id);
  //       match.order_type = order_type;
  //     } else {
  //       match.customer_id = new mongoose.Types.ObjectId(id);
  //     }

  //     match.status = { $nin: ['deleted', 'pending'] };

  //     const parcelOrders = await this.Order.aggregate([
  //       { $match: match },
  //       {
  //         $lookup: {
  //           from: 'riders',
  //           localField: 'rider_id',
  //           foreignField: '_id',
  //           as: 'rider',
  //         },
  //       },
  //       {
  //         $project: {
  //           _id: 1,
  //           rider_id: 1,
  //           weight: 1,
  //           customer_id: 1,
  //           sender_address: 1,
  //           receiver_address: 1,
  //           billing_detail: 1,
  //           status: 1,
  //           total_amount: 1,
  //           distance: 1,
  //           rating_to_rider: 1,
  //           rating_review: 1,
  //           rider_feedback: 1,
  //           secure: 1,
  //           payment_mode: 1,
  //           order_type: 1,
  //           createdAt: 1,
  //           tracking_id: 1,
  //           order_id: 1,
  //           rider: {
  //             name: { $arrayElemAt: ['$rider.name', 0] },
  //             email: { $arrayElemAt: ['$rider.email', 0] },
  //             phone: { $arrayElemAt: ['$rider.phone', 0] },
  //             profile_pic: { $arrayElemAt: ['$rider.profile_pic', 0] },
  //             gender: { $arrayElemAt: ['$rider.gender', 0] },
  //           },
  //         },
  //       },
  //       { $sort: { createdAt: -1 } },
  //       ...(isAll ? [] : [{ $limit: limit }]),
  //     ]);

  //     // ---------------- START: New Code for Customer Food Orders ----------------
  //     let enrichedFoodOrders = [];

  //     if (order_type === 'food' || isAll) {
  //       const foodOrders = await this.foodOrderModel
  //         .find({
  //           customer_id: id,
  //           status: { $in: ['completed', 'declined', 'cancelled'] },
  //         })
  //         .sort({ createdAt: -1 })
  //         .limit(isAll ? 100 : limit)
  //         .lean();

  //       const customerIds = [...new Set(foodOrders.map((o) => o.customer_id))];
  //       const restaurantIds = [
  //         ...new Set(foodOrders.map((o) => o.restaurant_id)),
  //       ];

  //       const [customers, restaurants] = await Promise.all([
  //         this.customerModel.find({ _id: { $in: customerIds } }).lean(),
  //         this.restaurantModel.find({ _id: { $in: restaurantIds } }).lean(),
  //       ]);

  //       const restaurantMap = new Map(
  //         restaurants.map((r) => [String(r._id), r]),
  //       );

  //       // -------- START: New Code Add Here - Enrich cartItems with food item info --------
  //       const allFoodItemIds = new Set<string>();
  //       foodOrders.forEach((order) => {
  //         (order.cart_items || []).forEach((ci: any) => {
  //           if (ci.food_item_id) {
  //             allFoodItemIds.add(ci.food_item_id.toString());
  //           }
  //         });
  //       });

  //       const foodItems = await this.dishItemModel
  //         .find({ _id: { $in: Array.from(allFoodItemIds) } })
  //         .select('_id name image veg_nonveg')
  //         .lean();

  //       const foodItemMap = new Map<string, any>();
  //       foodItems.forEach((item) => {
  //         foodItemMap.set(item._id.toString(), item);
  //       });
  //       // -------- END: New Code Add Here --------

  //       enrichedFoodOrders = foodOrders.map((order) => {
  //         const restaurant = restaurantMap.get(String(order.restaurant_id));
  //         const coordinates = Array.isArray(restaurant?.location?.coordinates)
  //           ? restaurant.location.coordinates
  //           : [];

  //         return {
  //           _id: order._id,
  //           order_type: 'food',
  //           customer_id: order.customer_id,
  //           status: order.status,
  //           payment_mode: order.payment_method_id,
  //           total_amount: order.total_amount,
  //           refund_amt: order.refund_amt ?? 0,
  //           refund_status: order.refund_status ?? '',
  //           cartItems: (order.cart_items || []).map((ci: any) => {
  //             const foodItem =
  //               foodItemMap.get(ci.food_item_id?.toString()) || {};
  //             return {
  //               ...ci,
  //               food_item_name: foodItem.name || null,
  //               food_item_image: foodItem.image || null,
  //               veg_nonveg: foodItem.veg_nonveg || null,
  //             };
  //           }),
  //           order_id: order.order_id,
  //           invoice_no: order.invoice_no,
  //           createdAt: order.createdAt ?? null,
  //           updatedAt: order.updatedAt ?? null,
  //           sender_address: {
  //             note: 'Restaurant Details',
  //             name: restaurant?.name ?? '',
  //             phone: restaurant?.phone ?? '',
  //             address: restaurant?.address ?? '',
  //             geo_location: {
  //               lat: coordinates[1] ?? null,
  //               lng: coordinates[0] ?? null,
  //             },
  //           },
  //           receiver_address: order.delivery_address ?? null,
  //           billing_detail: {
  //             delivery_fee: order.delivery_fee ?? 0,
  //             discount: order.coupon_amount ?? 0,
  //             distance_fee: order.distance_from_customer ?? 0,
  //             gst_fee: order.tax_amount ?? 0,
  //             platform_fee: order.packing_fee ?? 0,
  //             item_sub_total_amount: order.item_sub_total_amount ?? 0,
  //             after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
  //             total_amount: order.total_amount ?? 0,
  //             coupon_code: order.coupon_code ?? '',
  //             coupon_amount: order.coupon_amount ?? 0,
  //             restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
  //             payment_method_id: order.payment_method_id ?? '',
  //             transaction_id: order.transaction_id ?? '',
  //             payment_status: order.payment_status ?? '',
  //             invoice_no: order.invoice_no ?? '',
  //             tax_amount: order.tax_amount ?? '',
  //           },
  //           restaurant: {
  //             _id: restaurant?._id ?? null,
  //             name: restaurant?.name ?? '',
  //             phone: restaurant?.phone ?? '',
  //             address: restaurant?.address ?? '',
  //             geo_location: coordinates,
  //             banner: restaurant?.banner ?? '',
  //           },
  //           food_rating: order.food_rating ?? 0,
  //           food_review: order.food_review ?? 0,
  //           packaging_rating: order.packaging_rating ?? 0,
  //           taste_rating: order.taste_rating ?? 0,
  //           value_rating: order.value_rating ?? 0,
  //         };
  //       });
  //     }
  //     // ---------------- END: New Code for Customer Food Orders ----------------

  //     const allCustomerOrders = [
  //       ...parcelOrders,
  //       ...enrichedFoodOrders.filter(Boolean),
  //     ];

  //     return allCustomerOrders
  //       .sort(
  //         (a, b) =>
  //           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  //       )
  //       .slice(0, limit);
  //   } else {
  //     if (!isAll) {
  //       match.rider_id = new mongoose.Types.ObjectId(id);
  //       match.order_type = order_type;
  //     } else {
  //       match.rider_id = new mongoose.Types.ObjectId(id);
  //     }

  //     const parcelOrRideOrders = await this.Order.aggregate([
  //       { $match: match },
  //       {
  //         $lookup: {
  //           from: 'customers',
  //           localField: 'customer_id',
  //           foreignField: '_id',
  //           as: 'customer',
  //         },
  //       },
  //       {
  //         $project: {
  //           _id: 1,
  //           rider_id: 1,
  //           weight: 1,
  //           customer_id: 1,
  //           sender_address: 1,
  //           receiver_address: 1,
  //           billing_detail: 1,
  //           status: 1,
  //           total_amount: 1,
  //           distance: 1,
  //           rating_to_rider: 1,
  //           rating_review: 1,
  //           rider_feedback: 1,
  //           secure: 1,
  //           payment_mode: 1,
  //           order_type: 1,
  //           createdAt: 1,
  //           tracking_id: 1,
  //           customer: {
  //             _id: { $arrayElemAt: ['$customer._id', 0] },
  //             email: { $arrayElemAt: ['$customer.email', 0] },
  //             isDeleted: { $arrayElemAt: ['$customer.isDeleted', 0] },
  //             gender: { $arrayElemAt: ['$customer.gender', 0] },
  //             name: { $arrayElemAt: ['$customer.name', 0] },
  //             profile_pic: { $arrayElemAt: ['$customer.profile_pic', 0] },
  //             phone: { $arrayElemAt: ['$customer.phone', 0] },
  //           },
  //         },
  //       },
  //       { $sort: { createdAt: -1 } },
  //       ...(isAll ? [] : [{ $limit: limit }]),
  //     ]);

  //     // ---------------- START: New Code for Rider Food Orders ----------------
  //     let enrichedFoodOrders = [];

  //     if (order_type === 'food' || isAll) {
  //       const foodOrders = await this.foodOrderModel
  //         .find({
  //           rider_id: id,
  //           status: { $in: ['completed', 'declined', 'cancelled'] },
  //         })
  //         .sort({ createdAt: -1 })
  //         .limit(isAll ? 100 : limit)
  //         .lean();

  //       const customerIds = [...new Set(foodOrders.map((o) => o.customer_id))];
  //       const restaurantIds = [
  //         ...new Set(foodOrders.map((o) => o.restaurant_id)),
  //       ];

  //       const [customers, restaurants] = await Promise.all([
  //         this.customerModel.find({ _id: { $in: customerIds } }).lean(),
  //         this.restaurantModel.find({ _id: { $in: restaurantIds } }).lean(),
  //       ]);

  //       const customerMap = new Map(customers.map((c) => [String(c._id), c]));
  //       const restaurantMap = new Map(
  //         restaurants.map((r) => [String(r._id), r]),
  //       );

  //       // -------- START: New Code Add Here - Enrich cartItems with food item info --------
  //       const allFoodItemIds = new Set<string>();
  //       foodOrders.forEach((order) => {
  //         (order.cart_items || []).forEach((ci: any) => {
  //           if (ci.food_item_id) {
  //             allFoodItemIds.add(ci.food_item_id.toString());
  //           }
  //         });
  //       });

  //       const foodItems = await this.dishItemModel
  //         .find({ _id: { $in: Array.from(allFoodItemIds) } })
  //         .select('_id name image veg_nonveg')
  //         .lean();

  //       const foodItemMap = new Map<string, any>();
  //       foodItems.forEach((item) => {
  //         foodItemMap.set(item._id.toString(), item);
  //       });
  //       // -------- END: New Code Add Here --------

  //       enrichedFoodOrders = foodOrders.map((order) => {
  //         const customer = customerMap.get(String(order.customer_id));
  //         const restaurant = restaurantMap.get(String(order.restaurant_id));
  //         if (!customer || !restaurant) return null;

  //         const coordinates = Array.isArray(restaurant?.location?.coordinates)
  //           ? restaurant.location.coordinates
  //           : [];

  //         return {
  //           _id: order._id,
  //           order_type: 'food',
  //           status: order.status,
  //           rider_id: order.rider_id,
  //           customer_id: order.customer_id,
  //           refund_amt: order.refund_amt ?? 0,
  //           refund_status: order.refund_status ?? '',
  //           cartItems: (order.cart_items || []).map((ci: any) => {
  //             const foodItem =
  //               foodItemMap.get(ci.food_item_id?.toString()) || {};
  //             return {
  //               ...ci,
  //               food_item_name: foodItem.name || null,
  //               food_item_image: foodItem.image || null,
  //               veg_nonveg: foodItem.veg_nonveg || null,
  //             };
  //           }),
  //           order_id: order.order_id,
  //           invoice_no: order.invoice_no,
  //           createdAt: order.createdAt ?? null,
  //           updatedAt: order.updatedAt ?? null,
  //           distance: order.distance_from_customer ?? 0,
  //           sender_address: {
  //             note: 'Restaurant Details',
  //             name: restaurant?.name ?? '',
  //             phone: restaurant?.phone ?? '',
  //             address: restaurant?.address ?? '',
  //             geo_location: {
  //               lat: coordinates[1] ?? null,
  //               lng: coordinates[0] ?? null,
  //             },
  //           },
  //           receiver_address: order.delivery_address ?? null,
  //           billing_detail: {
  //             delivery_fee: order.delivery_fee ?? 0,
  //             discount: order.coupon_amount ?? 0,
  //             distance_fee: order.distance_from_customer ?? 0,
  //             gst_fee: order.tax_amount ?? 0,
  //             platform_fee: order.packing_fee ?? 0,
  //             item_sub_total_amount: order.item_sub_total_amount ?? 0,
  //             after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
  //             total_amount: order.total_amount ?? 0,
  //             coupon_code: order.coupon_code ?? '',
  //             coupon_amount: order.coupon_amount ?? 0,
  //             restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
  //             payment_method_id: order.payment_method_id ?? '',
  //             transaction_id: order.transaction_id ?? '',
  //             payment_status: order.payment_status ?? '',
  //             invoice_no: order.invoice_no ?? '',
  //             tax_amount: order.tax_amount ?? '',
  //           },
  //           total_amount: order.total_amount,
  //           payment_mode: order.payment_method_id,
  //           customer: {
  //             _id: customer._id,
  //             name: customer.name,
  //             email: customer.email,
  //             phone: customer.phone,
  //             profile_pic: customer.profile_pic,
  //           },
  //           restaurant: {
  //             _id: restaurant._id,
  //             name: restaurant.name,
  //             phone: restaurant.phone,
  //             address: restaurant.address,
  //             geo_location: coordinates,
  //             banner: restaurant.banner ?? '',
  //           },
  //         };
  //       });
  //     }
  //     // ---------------- END: New Code for Rider Food Orders ----------------

  //     const allRiderOrders = [
  //       ...parcelOrRideOrders,
  //       ...enrichedFoodOrders.filter(Boolean),
  //     ];

  //     return allRiderOrders
  //       .sort(
  //         (a, b) =>
  //           new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  //       )
  //       .slice(0, limit);
  //   }
  // }

  async getOrdersOfUser(
    id: string,
    type: 'customer' | 'rider',
    order_type: string,
    skip: number,
    limit: number,
  ) {
    const isAll = order_type === 'all';
    const match: any = { status: { $nin: ['deleted'] } };

    // Match by user type
    if (type === 'customer')
      match.customer_id = new mongoose.Types.ObjectId(id);
    else match.rider_id = new mongoose.Types.ObjectId(id);

    // Filter by order type if not 'all'
    if (!isAll) match.order_type = order_type;

    // --- 1. Parcel / Ride orders aggregation ---
    // const parcelOrdersPromise = this.Order.aggregate([
    //   { $match: match },
    //   {
    //     $lookup: {
    //       from: type === 'customer' ? 'riders' : 'customers',
    //       localField: type === 'customer' ? 'rider_id' : 'customer_id',
    //       foreignField: '_id',
    //       as: type === 'customer' ? 'rider' : 'customer',
    //     },
    //   },
    //   {
    //     $addFields: {
    //       customer:
    //         type === 'rider' ? { $arrayElemAt: ['$customer', 0] } : '$customer',
    //       rider:
    //         type === 'customer' ? { $arrayElemAt: ['$rider', 0] } : '$rider',
    //       source: 'ride',
    //     },
    //   },
    //   { $sort: { createdAt: -1 } },
    //   { $skip: skip },
    //   { $limit: limit },
    // ]);
    // --- 1. Parcel / Ride orders aggregation ---
    const parcelOrdersPromise = this.Order.aggregate([
      { $match: match },
      {
        $lookup: {
          from: type === 'customer' ? 'riders' : 'customers',
          localField: type === 'customer' ? 'rider_id' : 'customer_id',
          foreignField: '_id',
          as: type === 'customer' ? 'rider' : 'customer',
          pipeline: [
            {
              $project: {
                _id: 1,
                name: 1,
                phone: 1,
                email: 1,
                profile_image: 1,
                vehicle_info: 1,
                rating: 1,
              },
            },
          ],
        },
      },
      {
        $addFields: {
          customer:
            type === 'rider' ? { $arrayElemAt: ['$customer', 0] } : '$customer',
          rider:
            type === 'customer' ? { $arrayElemAt: ['$rider', 0] } : '$rider',
          source: 'ride',
        },
      },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
    ]);

    // --- 2. Food orders aggregation ---
    let foodOrdersPromise: Promise<any[]> = Promise.resolve([]);
    if (order_type === 'food' || isAll) {
      foodOrdersPromise = (async () => {
        const foodOrders = await this.foodOrderModel
          .find({
            [`${type}_id`]: new mongoose.Types.ObjectId(id),
            status: { $in: ['completed', 'declined', 'cancelled'] },
          })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean();

        if (!foodOrders.length) return [];

        const customerIds = [...new Set(foodOrders.map((o) => o.customer_id))];
        const restaurantIds = [
          ...new Set(foodOrders.map((o) => o.restaurant_id)),
        ];

        const [customers, restaurants] = await Promise.all([
          this.customerModel.find({ _id: { $in: customerIds } }).lean(),
          this.restaurantModel.find({ _id: { $in: restaurantIds } }).lean(),
        ]);

        const customerMap = new Map(customers.map((c) => [String(c._id), c]));
        const restaurantMap = new Map(
          restaurants.map((r) => [String(r._id), r]),
        );

        // Enrich cart items with food info
        const allFoodItemIds = new Set<string>();
        foodOrders.forEach((order) => {
          (order.cart_items || []).forEach((ci: any) => {
            if (ci.food_item_id) allFoodItemIds.add(ci.food_item_id.toString());
          });
        });

        const foodItems = await this.dishItemModel
          .find({ _id: { $in: Array.from(allFoodItemIds) } })
          .select('_id name image veg_nonveg')
          .lean();

        const foodItemMap = new Map(
          foodItems.map((item) => [item._id.toString(), item]),
        );

        return foodOrders
          .map((order) => {
            const customer = customerMap.get(String(order.customer_id));
            const restaurant = restaurantMap.get(String(order.restaurant_id));
            if (!customer || !restaurant) return null;

            const coordinates = Array.isArray(restaurant?.location?.coordinates)
              ? restaurant.location.coordinates
              : [];

            return {
              _id: order._id,
              order_type: 'food',
              status: order.status,
              rider_id: order.rider_id,
              customer_id: order.customer_id,
              refund_amt: order.refund_amt ?? 0,
              refund_status: order.refund_status ?? '',
              cartItems: (order.cart_items || []).map((ci: any) => {
                const foodItem =
                  (foodItemMap.get(ci.food_item_id?.toString()) as any) || {};
                return {
                  ...ci,
                  food_item_name: foodItem.name || null,
                  food_item_image: foodItem.image || null,
                  veg_nonveg: foodItem.veg_nonveg || null,
                };
              }),
              order_id: order.order_id,
              invoice_no: order.invoice_no,
              createdAt: order.createdAt,
              updatedAt: order.updatedAt,
              distance: order.distance_from_customer ?? 0,
              sender_address: {
                note: 'Restaurant Details',
                name: restaurant.name,
                phone: restaurant.phone,
                address: restaurant.address,
                geo_location: {
                  lat: coordinates[1] ?? null,
                  lng: coordinates[0] ?? null,
                },
              },
              receiver_address: order.delivery_address ?? null,
              billing_detail: {
                delivery_fee: order.delivery_fee ?? 0,
                discount: order.coupon_amount ?? 0,
                distance_fee: order.distance_from_customer ?? 0,
                gst_fee: order.tax_amount ?? 0,
                platform_fee: order.packing_fee ?? 0,
                item_sub_total_amount: order.item_sub_total_amount ?? 0,
                after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
                total_amount: order.total_amount ?? 0,
                coupon_code: order.coupon_code ?? '',
                coupon_amount: order.coupon_amount ?? 0,
                restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
                payment_method_id: order.payment_method_id ?? '',
                transaction_id: order.transaction_id ?? '',
                payment_status: order.payment_status ?? '',
                invoice_no: order.invoice_no ?? '',
                tax_amount: order.tax_amount ?? 0,
              },
              total_amount: order.total_amount,
              payment_mode: order.payment_method_id,
              customer,
              restaurant: {
                _id: restaurant._id,
                name: restaurant.name,
                phone: restaurant.phone,
                address: restaurant.address,
                geo_location: coordinates,
                banner: restaurant.banner ?? '',
              },
            };
          })
          .filter(Boolean);
      })();
    }

    // --- 3. Wait for both promises ---
    const [parcelOrders, foodOrders] = await Promise.all([
      parcelOrdersPromise,
      foodOrdersPromise,
    ]);

    // --- 4. Merge & sort by createdAt ---
    const allOrders = [...parcelOrders, ...foodOrders].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    // --- 5. Total counts ---
    const totalParcel = await this.Order.countDocuments(match);
    const totalFood =
      order_type === 'food' || isAll
        ? await this.foodOrderModel.countDocuments({
            [`${type}_id`]: new mongoose.Types.ObjectId(id),
            status: { $in: ['completed', 'declined', 'cancelled'] },
          })
        : 0;

    return {
      totalRecords: totalParcel + totalFood,
      data: allOrders,
    };
  }

  /*****Rider accepted the order **** */

  // async riderAcceptOrder(riderAcceptOrderDto, user) {
  //   try {
  //     const parcelId = new mongoose.Types.ObjectId(
  //       riderAcceptOrderDto.parcel_id,
  //     );
  //     const riderId = new mongoose.Types.ObjectId(user.id);
  //     //   console.log('Step 1: Parsed parcel and rider IDs');

  //     const rinfo = await this.riderService.getLoggedInRiderInfo(user.id);
  //     //  console.log('Step 2: Fetched rider info:', rinfo);

  //     // ✅ Step 2a: Check wallet balance >= 200
  //     const checkSufficientBalance = await this.walletService.getBalance(
  //       user.id,
  //     );
  //     if (!checkSufficientBalance || checkSufficientBalance.balance < 200) {
  //       console.error(
  //         `❌ Rider ${riderId} balance (${checkSufficientBalance?.balance || 0}) is below minimum ₹200`,
  //       );
  //       throw new BadRequestException({
  //         statusCode: 400,
  //         status: 'error',
  //         message: 'Insufficient balance. Please recharge your wallet.',
  //       });
  //     }

  //     const canAcceptViaWallet = await this.walletService.canAcceptRide(
  //       user.id,
  //       user,
  //     );
  //     if (!canAcceptViaWallet) {
  //       //  console.log('Step 3: Wallet balance insufficient');
  //       throw new BadRequestException({
  //         statusCode: 400,
  //         status: 'error',
  //         message: 'Insufficient balance. Please recharge your wallet.',
  //       });
  //     }
  //     //    console.log('Step 3: Wallet balance check passed');

  //     if (rinfo.availability_status !== 'available' || !rinfo.is_online) {
  //       //  console.log('Step 4: Rider unavailable');
  //       return 'UNAVAILABLE';
  //     }
  //     // console.log('Step 4: Rider availability confirmed');

  //     const updatedOrder = await this.Order.findOneAndUpdate(
  //       {
  //         _id: parcelId,
  //         status: { $in: ['find-rider', 'pending'] },
  //       },
  //       {
  //         $set: {
  //           rider_id: riderId,
  //           status: 'accepted',
  //         },
  //       },
  //       { new: true },
  //     );

  //     if (!updatedOrder) {
  //       //  console.log('Step 5: Order already accepted by another rider');
  //       return 'ALREADY_ACCEPTED';
  //     }
  //     // console.log('Step 5: Order accepted by this rider:', updatedOrder._id);

  //     this.location.server.emit('remove-tracking-id', {
  //       user_id: updatedOrder.rider_id,
  //       order_id: updatedOrder._id,
  //     });
  //     //   console.log('Step 6: Emitted remove-tracking-id event');

  //     await this.riderService.updateRiderAvailability(
  //       { availability_status: 'occupied' },
  //       user.id,
  //     );
  //     //   console.log('Step 7: Rider marked as occupied');

  //     const data = await this.Order.aggregate([
  //       { $match: { _id: parcelId } },
  //       {
  //         $lookup: {
  //           from: 'riders',
  //           localField: 'rider_id',
  //           foreignField: '_id',
  //           as: 'rider',
  //         },
  //       },
  //       {
  //         $lookup: {
  //           from: 'customers',
  //           localField: 'customer_id',
  //           foreignField: '_id',
  //           as: 'customer',
  //         },
  //       },
  //       {
  //         $lookup: {
  //           from: 'reviews',
  //           let: { riderId: '$rider_id' },
  //           pipeline: [
  //             {
  //               $match: {
  //                 $expr: {
  //                   $and: [
  //                     { $eq: ['$rider_id', '$$riderId'] },
  //                     { $eq: ['$review_to_rider', true] },
  //                     { $in: ['$type', ['RIDE', 'PARCEL']] },
  //                   ],
  //                 },
  //               },
  //             },
  //             {
  //               $group: {
  //                 _id: null,
  //                 averageRating: { $avg: '$rating' },
  //                 totalReviews: { $sum: 1 },
  //               },
  //             },
  //           ],
  //           as: 'riderReviews',
  //         },
  //       },
  //       { $unwind: { path: '$rider', preserveNullAndEmptyArrays: true } },
  //       { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
  //       {
  //         $project: {
  //           _id: 1,
  //           customer_id: 1,
  //           rider_id: 1,
  //           sender_address: 1,
  //           receiver_address: 1,
  //           billing_detail: 1,
  //           weight: 1,
  //           type: 1,
  //           order_type: 1,
  //           payment_mode: 1,
  //           status: 1,
  //           total_amount: 1,
  //           distance: 1,
  //           parcel_otp: 1,
  //           secure: 1,
  //           rider: {
  //             _id: '$rider._id',
  //             name: '$rider.name',
  //             email: '$rider.email',
  //             phone: '$rider.phone',
  //             profile_pic: '$rider.profile_pic',
  //             geo_location: '$rider.current_location',
  //             vehicle_info: '$rider.vehicle_info',
  //           },
  //           customer: {
  //             _id: '$customer._id',
  //             name: '$customer.name',
  //             email: '$customer.email',
  //             phone: '$customer.phone',
  //             profile_pic: '$customer.profile_pic',
  //             geo_location: '$customer.current_location',
  //           },
  //           riderReviews: {
  //             $cond: {
  //               if: { $gt: [{ $size: '$riderReviews' }, 0] },
  //               then: {
  //                 averageRating: {
  //                   $round: [
  //                     { $arrayElemAt: ['$riderReviews.averageRating', 0] },
  //                     2,
  //                   ],
  //                 },
  //                 totalReviews: {
  //                   $arrayElemAt: ['$riderReviews.totalReviews', 0],
  //                 },
  //               },
  //               else: { averageRating: 0, totalReviews: 0 },
  //             },
  //           },
  //         },
  //       },
  //     ]);

  //     if (!data || !data[0]) {
  //       //   console.error('Step 8: Aggregation failed or empty data');
  //       throw new InternalServerErrorException({
  //         statusCode: 500,
  //         status: 'error',
  //         message: 'Something went wrong while processing the order.',
  //       });
  //     }
  //     // console.log('Step 8: Aggregated data ready');

  //     const customer = await this.customerModel.findById(data[0].customer_id);
  //     const ndata = data[0];
  //     ndata.route = 'searchingRide';
  //     console.log('Step 9: Fetched customer info for FCM');

  //     if (customer.fcm_token) {
  //       const fcmMessage = {
  //         notification: {
  //           title:
  //             ndata.order_type === 'ride'
  //               ? 'Ride request accepted'
  //               : 'Parcel delivery request accepted',
  //           body:
  //             ndata.order_type === 'ride'
  //               ? 'Your ride request has been accepted. The ride is on the way.'
  //               : 'Your parcel delivery has been accepted. The ride is on its way.',
  //         },
  //         data: {
  //           notification_data: JSON.stringify(ndata),
  //           route: 'searchingRide',
  //         },
  //         token: customer.fcm_token,
  //         android: {
  //           priority: 'high',
  //           notification: { icon: 'ic_launcher', color: '#FF5733' },
  //         },
  //         apns: {
  //           headers: { 'apns-priority': '10' },
  //           payload: {
  //             aps: {
  //               alert: {
  //                 title:
  //                   ndata.order_type === 'ride'
  //                     ? 'Ride request accepted'
  //                     : 'Parcel delivery request accepted',
  //                 body:
  //                   ndata.order_type === 'ride'
  //                     ? 'Your ride request has been accepted. The ride is on the way.'
  //                     : 'Your parcel delivery has been accepted. The ride is on its way.',
  //               },
  //               'content-available': 1,
  //             },
  //           },
  //         },
  //       };

  //       await this.firebaseCustomer.messaging().send(fcmMessage);
  //       //   console.log('Step 10: FCM sent to customer');
  //     } else {
  //       // console.warn(
  //       //   `Customer ${customer._id} has no FCM token. Skipping FCM.`,
  //       // );
  //     }

  //     const currentLocation = updatedOrder.sender_address?.geo_location;
  //     if (currentLocation) {
  //       //    console.log('Step 11: Notifying nearby riders...');
  //       const radius = 10000;

  //       const riders = await this.riderModel.find({
  //         is_online: true,
  //         availability_status: 'available',
  //         is_deleted: false,
  //         is_blocked: false,
  //         is_suspended: false,
  //         fcm_token: { $ne: null },
  //         'current_location.lat': { $ne: null },
  //         'current_location.lng': { $ne: null },
  //       });

  //       const haversine = (lat1, lon1, lat2, lon2) => {
  //         const R = 6371000;
  //         const toRad = (deg) => (deg * Math.PI) / 180;
  //         const dLat = toRad(lat2 - lat1);
  //         const dLon = toRad(lon2 - lon1);
  //         const a =
  //           Math.sin(dLat / 2) ** 2 +
  //           Math.cos(toRad(lat1)) *
  //             Math.cos(toRad(lat2)) *
  //             Math.sin(dLon / 2) ** 2;
  //         return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  //       };

  //       for (let rider of riders) {
  //         const distance = haversine(
  //           currentLocation.lat,
  //           currentLocation.lng,
  //           rider.current_location.lat,
  //           rider.current_location.lng,
  //         );

  //         if (
  //           distance <= radius &&
  //           rider._id.toString() !== rinfo.id.toString()
  //         ) {
  //           if (rider.fcm_token) {
  //             const message = {
  //               notification: {
  //                 title:
  //                   updatedOrder.order_type === 'parcel'
  //                     ? 'Parcel order accepted'
  //                     : 'Ride accepted',
  //                 body:
  //                   updatedOrder.order_type === 'parcel'
  //                     ? 'This parcel order has been accepted by another rider.'
  //                     : 'This ride request has been accepted by another rider.',
  //               },
  //               data: {
  //                 notification_data: JSON.stringify(ndata),
  //                 route: 'homeRefresh',
  //               },
  //               token: rider.fcm_token,
  //               android: { priority: 'high' },
  //               apns: {
  //                 headers: { 'apns-priority': '10' },
  //                 payload: {
  //                   aps: {
  //                     alert: {
  //                       title:
  //                         updatedOrder.order_type === 'parcel'
  //                           ? 'Parcel order accepted'
  //                           : 'Ride accepted',
  //                       body:
  //                         updatedOrder.order_type === 'parcel'
  //                           ? 'This parcel order has been accepted by another rider.'
  //                           : 'This ride request has been accepted by another rider.',
  //                     },
  //                     'content-available': 1,
  //                   },
  //                 },
  //               },
  //             };

  //             try {
  //               await this.firebaseRider.messaging().send(message);
  //               //    console.log(`Step 12: FCM sent to nearby rider ${rider._id}`);
  //             } catch (err) {
  //               console.error(
  //                 `Notification error for rider ${rider._id}: ${err.message}`,
  //               );
  //               if (
  //                 err.code === 'messaging/registration-token-not-registered'
  //               ) {
  //                 await this.riderModel.findByIdAndUpdate(rider._id, {
  //                   $unset: { fcm_token: '' },
  //                 });
  //               }
  //             }
  //           } else {
  //             console.warn(
  //               `Rider ${rider._id} has no FCM token. Skipping FCM.`,
  //             );
  //           }
  //         }
  //       }
  //     }

  //     //   console.log('Step 13: Rider accepted order successfully');
  //     return ndata;
  //   } catch (error) {
  //     console.error('Error in riderAcceptOrder:', error.message);
  //     throw new InternalServerErrorException({
  //       statusCode: 500,
  //       status: 'error',
  //       message:
  //         error.message || 'An error occurred while accepting the order.',
  //     });
  //   }
  // }

  async riderAcceptOrder(riderAcceptOrderDto, user) {
    try {
      const parcelId = new mongoose.Types.ObjectId(
        riderAcceptOrderDto.parcel_id,
      );
      const riderId = new mongoose.Types.ObjectId(user.id);

      // Step 1: Parallel validation checks
      const [rinfo, balanceData, canAcceptViaWallet] = await Promise.all([
        this.riderService.getLoggedInRiderInfo(user.id),
        this.walletService.getBalance(user.id),
        this.walletService.canAcceptRide(user.id, user),
      ]);

      const getServiceConfig = await this.contactModel
        .findOne()
        .select('_id max_delivery_distance_km min_balance_required')
        .lean()
        .exec();

      // Step 2: Quick validation checks
      const minBalanceRequired = getServiceConfig?.min_balance_required ?? 200;

      // Step 2: Quick validation checks
      if (
        !balanceData ||
        balanceData.balance < minBalanceRequired ||
        !canAcceptViaWallet
      ) {
        throw new BadRequestException({
          statusCode: 400,
          status: 'error',
          message: 'Insufficient balance. Please recharge your wallet.',
        });
      }

      if (rinfo.availability_status !== 'available' || !rinfo.is_online) {
        return 'UNAVAILABLE';
      }

      // Step 3: Accept the order atomically
      const updatedOrder = await this.Order.findOneAndUpdate(
        { _id: parcelId, status: { $in: ['find-rider', 'pending'] } },
        { $set: { rider_id: riderId, status: 'accepted' } },
        { new: true },
      );

      if (!updatedOrder) return 'ALREADY_ACCEPTED';

      // Step 4: Parallel operations for immediate response
      const [, orderData] = await Promise.all([
        // Update rider availability (non-blocking)
        this.riderService.updateRiderAvailability(
          { availability_status: 'occupied' },
          user.id,
        ),
        // Get essential order data with optimized aggregation
        this.getOrderDataForResponse(parcelId),
      ]);

      // Step 5: Emit tracking event (non-blocking)
      this.location.server.emit('remove-tracking-id', {
        user_id: updatedOrder.rider_id,
        order_id: updatedOrder._id,
      });

      // Step 6: Send notifications asynchronously (don't wait)
      this.sendAcceptanceNotifications(updatedOrder, orderData, rinfo.id).catch(
        (error) => console.error('Notification error:', error),
      );

      return orderData;
    } catch (error) {
      console.error('Error in riderAcceptOrder:', error);
      throw new InternalServerErrorException({
        statusCode: 500,
        status: 'error',
        message:
          error.message || 'An error occurred while accepting the order.',
      });
    }
  }

  // Simple in-memory cache for rider reviews
  private riderReviewsCache = new Map<
    string,
    { averageRating: number; totalReviews: number; timestamp: number }
  >();
  // private readonly CACHE_TTL = 1 * 60 * 1000; // 5 minute
  private readonly CACHE_TTL = 20 * 1000; // 20 seconds

  // Get cached rider reviews or fetch from database
  private async getRiderReviews(riderId: string) {
    const cacheKey = `rider_${riderId}`;
    const cached = this.riderReviewsCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached;
    }

    // Fetch from database
    const reviews = await this.reviewModel.aggregate([
      {
        $match: {
          rider_id: new mongoose.Types.ObjectId(riderId),
          review_to_rider: true,
          type: { $in: ['RIDE', 'PARCEL'] },
        },
      },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
        },
      },
    ]);

    const result =
      reviews.length > 0
        ? {
            averageRating: Math.round(reviews[0].averageRating * 100) / 100,
            totalReviews: reviews[0].totalReviews,
            timestamp: Date.now(),
          }
        : { averageRating: 0, totalReviews: 0, timestamp: Date.now() };

    this.riderReviewsCache.set(cacheKey, result);
    return result;
  }

  // Optimized method to get order data for response
  private async getOrderDataForResponse(parcelId) {
    // Get basic order data with rider and customer info (without reviews)
    const [orderData] = await this.Order.aggregate([
      { $match: { _id: parcelId } },
      {
        $lookup: {
          from: 'riders',
          localField: 'rider_id',
          foreignField: '_id',
          as: 'rider',
          pipeline: [
            {
              $project: {
                _id: 1,
                name: 1,
                email: 1,
                phone: 1,
                profile_pic: 1,
                current_location: 1,
                vehicle_info: 1,
              },
            },
          ],
        },
      },
      {
        $lookup: {
          from: 'customers',
          localField: 'customer_id',
          foreignField: '_id',
          as: 'customer',
          pipeline: [
            {
              $project: {
                _id: 1,
                name: 1,
                email: 1,
                phone: 1,
                profile_pic: 1,
                current_location: 1,
              },
            },
          ],
        },
      },
      { $unwind: { path: '$rider', preserveNullAndEmptyArrays: true } },
      { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          customer_id: 1,
          rider_id: 1,
          sender_address: 1,
          receiver_address: 1,
          billing_detail: 1,
          weight: 1,
          type: 1,
          order_type: 1,
          payment_mode: 1,
          status: 1,
          total_amount: 1,
          distance: 1,
          parcel_otp: 1,
          secure: 1,
          rider: {
            _id: '$rider._id',
            name: '$rider.name',
            email: '$rider.email',
            phone: '$rider.phone',
            profile_pic: '$rider.profile_pic',
            geo_location: '$rider.current_location',
            vehicle_info: '$rider.vehicle_info',
          },
          customer: {
            _id: '$customer._id',
            name: '$customer.name',
            email: '$customer.email',
            phone: '$customer.phone',
            profile_pic: '$customer.profile_pic',
            geo_location: '$customer.current_location',
          },
        },
      },
    ]);

    if (!orderData) {
      throw new InternalServerErrorException('Failed to fetch order data');
    }

    // Get rider reviews from cache or database
    const riderReviews = await this.getRiderReviews(
      orderData.rider_id.toString(),
    );

    // Add reviews to order data
    orderData.riderReviews = {
      averageRating: riderReviews.averageRating,
      totalReviews: riderReviews.totalReviews,
    };

    orderData.route = 'searchingRide';
    return orderData;
  }

  // Async method to handle notifications without blocking response
  private async sendAcceptanceNotifications(updatedOrder, orderData, riderId) {
    try {
      const fcmTasks = [];

      // Get customer FCM token
      const customer = await this.customerModel
        .findById(orderData.customer_id)
        .select('fcm_token')
        .lean();

      if (customer?.fcm_token) {
        fcmTasks.push(
          this.firebaseCustomer.messaging().send({
            notification: {
              title:
                orderData.order_type === 'ride'
                  ? 'Ride request accepted'
                  : 'Parcel delivery request accepted',
              body:
                orderData.order_type === 'ride'
                  ? 'Your ride request has been accepted. The ride is on the way.'
                  : 'Your parcel delivery has been accepted. The ride is on its way.',
            },
            data: {
              notification_data: JSON.stringify(orderData),
              route: 'searchingRide',
            },
            token: customer.fcm_token,
            android: {
              priority: 'high',
              notification: { icon: 'ic_launcher', color: '#FF5733' },
            },
            apns: {
              headers: { 'apns-priority': '10' },
              payload: {
                aps: { alert: { title: '', body: '' }, 'content-available': 1 },
              },
            },
          }),
        );
      }

      // Notify nearby riders
      const currentLocation = updatedOrder.sender_address?.geo_location;
      if (currentLocation) {
        const radius = 10 / 6371; // 10 km in radians
        const nearbyRiders = await this.riderModel
          .find({
            is_online: true,
            availability_status: 'available',
            fcm_token: { $ne: null },
            current_location: {
              $geoWithin: {
                $centerSphere: [
                  [currentLocation.lng, currentLocation.lat],
                  radius,
                ],
              },
            },
            _id: { $ne: riderId },
          })
          .select('fcm_token')
          .lean();

        nearbyRiders.forEach((rider) => {
          fcmTasks.push(
            this.firebaseRider.messaging().send({
              notification: {
                title:
                  orderData.order_type === 'parcel'
                    ? 'Parcel order accepted'
                    : 'Ride accepted',
                body:
                  orderData.order_type === 'parcel'
                    ? 'This parcel order has been accepted by another rider.'
                    : 'This ride request has been accepted by another rider.',
              },
              data: {
                notification_data: JSON.stringify(orderData),
                route: 'homeRefresh',
              },
              token: rider.fcm_token,
              android: { priority: 'high' },
              apns: {
                headers: { 'apns-priority': '10' },
                payload: { aps: { alert: {}, 'content-available': 1 } },
              },
            }),
          );
        });
      }

      // Send all notifications
      await Promise.allSettled(fcmTasks);
    } catch (error) {
      console.error('Error sending notifications:', error);
    }
  }

  /**
   * ✅ Separate helper for notifying nearby riders
   * Runs asynchronously and doesn’t block response
   */
  async notifyNearbyRiders(updatedOrder, currentRiderId, ndata) {
    const currentLocation = updatedOrder.sender_address?.geo_location;
    if (!currentLocation) return;

    const radius = 10000;
    const riders = await this.riderModel
      .find({
        is_online: true,
        availability_status: 'available',
        is_deleted: false,
        is_blocked: false,
        is_suspended: false,
        fcm_token: { $ne: null },
      })
      .select('fcm_token current_location _id')
      .lean();

    const R = 6371000;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const haversine = (lat1, lon1, lat2, lon2) => {
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    for (const rider of riders) {
      if (!rider.current_location) continue;
      const distance = haversine(
        currentLocation.lat,
        currentLocation.lng,
        rider.current_location.lat,
        rider.current_location.lng,
      );

      if (
        distance <= radius &&
        rider._id.toString() !== currentRiderId.toString()
      ) {
        const message = {
          notification: {
            title:
              updatedOrder.order_type === 'parcel'
                ? 'Parcel order accepted'
                : 'Ride accepted',
            body:
              updatedOrder.order_type === 'parcel'
                ? 'This parcel order has been accepted by another rider.'
                : 'This ride request has been accepted by another rider.',
          },
          data: {
            notification_data: JSON.stringify(ndata),
            route: 'homeRefresh',
          },
          token: rider.fcm_token,
        };

        this.firebaseRider
          .messaging()
          .send(message)
          .catch(async (err) => {
            if (err.code === 'messaging/registration-token-not-registered') {
              await this.riderModel.findByIdAndUpdate(rider._id, {
                $unset: { fcm_token: '' },
              });
            }
          });
      }
    }
  }

  /*****Update Order Status by Rider and Customer********** */
  async UpdateOrderStatus(updateParcelOrderDto, user: any) {
    if (updateParcelOrderDto.status == 'rejected') {
      const data = await this.Order.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId(updateParcelOrderDto.parcel_id) },
        // { $addToSet: { rejected_by_riders: user.id } },
        { new: true },
      );
      this.location.server.emit('remove-tracking-id', {
        user_id: data.rider_id,
        order_id: data._id,
      });
      let riderAvailableDto = new RiderAvailableDto();
      riderAvailableDto.availability_status = 'available';
      let rider = await this.riderService.updateRiderAvailability(
        riderAvailableDto,
        user.id,
      );
      return rider;
    }

    // Haversine formula to calculate distance between two points in meters
    function haversine(lat1, lon1, lat2, lon2) {
      const R = 6371000; // Earth radius in meters
      const φ1 = lat1 * (Math.PI / 180); // Convert latitude to radians
      const φ2 = lat2 * (Math.PI / 180); // Convert latitude to radians
      const Δφ = (lat2 - lat1) * (Math.PI / 180); // Latitude difference in radians
      const Δλ = (lon2 - lon1) * (Math.PI / 180); // Longitude difference in radians

      // Apply Haversine formula
      const a =
        Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
        Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

      // Distance in meters
      const distance = R * c;
      return distance; // Returns distance in meters
    }
    if (
      user.user_type === 'customer' &&
      updateParcelOrderDto.status === 'pending'
    ) {
      try {
        // console.log(
        //   '🔄 Attempting to update parcel order:',
        //   updateParcelOrderDto.parcel_id,
        // );

        const data = await this.Order.findOneAndUpdate(
          {
            _id: new mongoose.Types.ObjectId(updateParcelOrderDto.parcel_id),
            status: { $in: ['find-rider'] },
          },
          { status: 'pending' },
          { new: true },
        );

        if (!data) {
          console.error('❌ Order not found or not in correct status');
          throw new Error('Order not found or not eligible for update');
        }

        const currentLocation = data.sender_address?.geo_location ?? null;

        if (!currentLocation) {
          console.warn(
            '⚠️ No sender location available, skipping rider search.',
          );
          return data;
        }

        const radiusInMeters = 1000; // 1 km

        const totalRiders = await this.riderModel.countDocuments({
          is_online: true,
          availability_status: 'available',
          is_deleted: false,
          is_blocked: false,
          is_suspended: false,
          fcm_token: { $ne: null },
          'current_location.lat': { $ne: null },
          'current_location.lng': { $ne: null },
        });

        //  console.log(`🧍‍♂️ Total online/available riders: ${totalRiders}`);

        const riders = await this.riderModel.find({
          is_online: true,
          availability_status: 'available',
          is_deleted: false,
          is_blocked: false,
          is_suspended: false,
          fcm_token: { $ne: null },
          'current_location.lat': { $ne: null },
          'current_location.lng': { $ne: null },
        });

        const nearbyRiders = riders.filter((rider) => {
          const distance = haversine(
            currentLocation.lat,
            currentLocation.lng,
            rider.current_location.lat,
            rider.current_location.lng,
          );
          return distance <= radiusInMeters;
        });

        // console.log(
        //   `📍 Nearby riders within ${radiusInMeters}m: ${nearbyRiders.length}`,
        // );

        for (const rider of nearbyRiders) {
          const title =
            data.order_type === 'parcel'
              ? 'Parcel order request status change to  pending'
              : 'Ride pending request status change to  pending';
          const body =
            data.order_type === 'parcel'
              ? 'Your parcel order has been request status change to  pending.'
              : 'Your ride request has been request status change to  pending.';

          if (rider.fcm_token) {
            //  console.log(`📤 Sending notification to rider ${rider._id}`);

            const message = {
              notification: { title, body },
              token: rider.fcm_token,
              data: {
                notification_data: JSON.stringify(data),
                route: 'pendingOrder',
              },
              android: {
                priority: 'high',
                notification: {
                  icon: 'ic_launcher',
                  color: '#FF5733',
                },
              },
              apns: {
                headers: { 'apns-priority': '10' },
                payload: {
                  aps: {
                    alert: { title, body },
                    'content-available': 1,
                  },
                },
              },
            };

            try {
              // await this.firebaseRider.messaging().send(message);
              // console.log(`✅ Notification sent to rider ${rider._id}`);
            } catch (err) {
              console.error(
                `❌ Notification error for rider ${rider._id}:`,
                err.message || err,
              );

              if (err.code === 'messaging/registration-token-not-registered') {
                await this.riderModel.findByIdAndUpdate(rider._id, {
                  $unset: { fcm_token: '' },
                });
                console.log(
                  `🧹 Removed invalid FCM token for rider ${rider._id}`,
                );
              }
            }
          }
        }

        return data;
      } catch (error) {
        console.error('🚨 Unexpected error:', error.message || error);
        throw new Error('Something went wrong while updating the order status');
      }
    }

    // From there my Shivendra code start here

    if (
      user.user_type === 'customer' &&
      updateParcelOrderDto.status === 'deleted'
    ) {
      try {
        const parcelId = updateParcelOrderDto.parcel_id;

        // Attempt to update the order status to "deleted"
        const data = await this.Order.findOneAndUpdate(
          {
            _id: new mongoose.Types.ObjectId(parcelId),
            status: { $in: ['pending', 'find-rider'] },
          },
          { status: 'deleted' },
          { new: true },
        );

        // If no order was found and updated
        if (!data) {
          throw new NotFoundException('No matching order found to cancel');
        }

        // Get sender location for nearby rider search
        const currentLocation = data.sender_address?.geo_location ?? null;

        if (currentLocation) {
          const radiusInMeters = 10000; // 1km radius

          // Log total riders in the system
          const totalRiders = await this.riderModel.countDocuments({
            is_online: true, // Only online riders
            availability_status: 'available', // Only available riders
            is_deleted: false, // Exclude deleted riders
            is_blocked: false,
            is_suspended: false,
            fcm_token: { $ne: null }, // Ensure the rider has a valid FCM token
            'current_location.lat': { $ne: null }, // Ensure the rider has a valid latitude
            'current_location.lng': { $ne: null }, // Ensure the rider has a valid longitude
          });

          // console.log(
          //   `Total number of available and online riders: ${totalRiders}`,
          // );

          // Fetch all riders who are online and available (no geospatial filter yet)
          const riders = await this.riderModel.find({
            is_online: true, // Only online riders
            availability_status: 'available', // Only available riders
            is_deleted: false, // Exclude deleted riders
            is_blocked: false,
            is_suspended: false,
            fcm_token: { $ne: null }, // Ensure the rider has a valid FCM token
            'current_location.lat': { $ne: null }, // Ensure the rider has a valid latitude
            'current_location.lng': { $ne: null }, // Ensure the rider has a valid longitude
          });

          // Filter riders manually within the specified radius using the Haversine formula
          const nearbyRiders = riders.filter((rider) => {
            const distance = haversine(
              currentLocation.lat,
              currentLocation.lng,
              rider.current_location.lat,
              rider.current_location.lng,
            );
            return distance <= radiusInMeters; // Only riders within 1km
          });

          // console.log(
          //   `Number of nearby riders within ${radiusInMeters} meters: ${nearbyRiders.length}`,
          // );

          // Loop through the nearby riders and send them a notification
          for (let rider of nearbyRiders) {
            const title =
              data.order_type === 'parcel'
                ? 'Parcel order cancelled'
                : 'Ride cancelled';
            const body =
              data.order_type === 'parcel'
                ? 'Your parcel order has been cancelled.'
                : 'Your ride request has been cancelled.';

            if (rider.fcm_token) {
              // ✅ Add log before sending notification
              // console.log(
              //   `Sending notification to Rider ID: ${rider._id}, Name: ${rider.name || 'N/A'}, Token: ${rider.fcm_token}`,
              // );
              const message = {
                notification: { title, body },
                token: rider.fcm_token,
                data: {
                  notification_data: JSON.stringify(data),
                  route: 'deletedOrder',
                },
                android: {
                  priority: 'high',
                  notification: {
                    icon: 'ic_launcher',
                    color: '#FF5733', // Optional, sets the color of the icon
                  },
                },
                apns: {
                  headers: { 'apns-priority': '10' },
                  payload: {
                    aps: {
                      alert: { title, body },
                      'content-available': 1,
                    },
                  },
                },
              };

              try {
                // Send the notification
                await this.firebaseRider.messaging().send(message);
                // console.log(`Notification sent to rider ${rider._id}`);
              } catch (err) {
                console.error(
                  `Failed to notify rider ${rider._id}:`,
                  err.message || err,
                );
                if (
                  err.code === 'messaging/registration-token-not-registered'
                ) {
                  await this.riderModel.findByIdAndUpdate(rider._id, {
                    $unset: { fcm_token: '' },
                  });
                  console.log(
                    `🧹 Removed invalid FCM token for rider ${rider._id}`,
                  );
                }
              }
            }
          }
        }

        return data;
      } catch (error) {
        console.error('Error while cancelling parcel order:', error);
        throw new InternalServerErrorException('Something went wrong');
      }
    }

    // End of shivendra code of status deleted
    // console.log('Order Status:', updateParcelOrderDto.status);

    if (
      user.user_type == 'rider' &&
      updateParcelOrderDto.status == 'completed'
    ) {
      // ✅ Mark rider as available
      let riderAvailableDto = new RiderAvailableDto();
      riderAvailableDto.availability_status = 'available';
      let rider_data = await this.riderService.updateRiderAvailability(
        riderAvailableDto,
        user.id,
      );
      //  console.log('✅ Rider marked as available');

      // ✅ Fetch the completed order
      const order = await this.Order.findOne({
        _id: new mongoose.Types.ObjectId(updateParcelOrderDto.parcel_id),
      }).lean();
      if (!order) {
        throw new HttpException('Order not found', HttpStatus.NOT_FOUND);
      }
      //   console.log('✅ Parcel order fetched:', order);

      const billingDetail = order.billing_detail;
      const platformFee = billingDetail.platform_fee || 0;
      const deliveryFee = billingDetail.delivery_fee || 0;
      const gstFee = billingDetail.gst_fee || 0;
      const deductionAmount = platformFee + gstFee;
      const totalAmount = order.total_amount || 0;
      const riderId = order.rider_id;

      // ------------------ NEW WALLET DEDUCTION LOGIC START ------------------
      const totalOrders = await this.Order.countDocuments({
        rider_id: user.id,
        status: { $in: ['completed', 'rejected'] },
      });

      let riderDeduction = platformFee + gstFee;
      let adminCommission = 0;

      const getServiceConfig = await this.contactModel
        .findOne()
        .select(
          '_id max_delivery_distance_km min_balance_required max_free_rides',
        )
        .lean()
        .exec();

      // Extract max_free_rides with fallback
      const maxFreeRides = getServiceConfig?.max_free_rides || 15;

      if (totalOrders >= maxFreeRides) {
        // START: Admin Commission Logic
        const getOrderWiseAdminCommission = await this.distanceRateModel
          .findOne({
            distance_rate_type: order.order_type.toLowerCase(),
          })
          .lean();

        if (
          getOrderWiseAdminCommission &&
          getOrderWiseAdminCommission.admin_commission_percent
        ) {
          // Use DB value if available
          adminCommission =
            (totalAmount *
              getOrderWiseAdminCommission.admin_commission_percent) /
            100;
          console.log(
            `🧾 Rider >=15 orders: Deduct GST+Platform=${riderDeduction}, Admin Commission=${adminCommission} (from DB)`,
          );
        } else {
          // Default to 5% if no DB config found
          adminCommission = totalAmount * 0.05;
          console.log(
            `🧾 Rider >=15 orders: Deduct GST+Platform=${riderDeduction}, Admin Commission=${adminCommission} (default 5%)`,
          );
        }
        // END: Admin Commission Logic
      } else {
        console.log(
          `🟡 Rider <15 orders: Deduct only GST+Platform=${riderDeduction}`,
        );
      }

      // Deduct from rider wallet
      if (riderDeduction > 0) {
        const walletUpdateBody: UpdateWalletDto = {
          created_by: user.id,
          user_type: 'rider',
          amount: riderDeduction,
          admin_commission_amount: adminCommission,
          type: 'debit',
          status: 'completed',
          reason: 'deducted platform_fee and GST',
          currency: 'INR',
          payment_id: 'pay_' + randomBytes(10).toString('hex').substring(0, 14),
        };
        await this.walletService.updateBalance(walletUpdateBody, user);
      }

      // Deduct admin commission if applicable

      const riderNetEarnings = totalAmount - riderDeduction - adminCommission;

      // Credit rider earnings
      const AddTotalEarningBody: UpdateWalletDto = {
        created_by: user.id,
        user_type: 'rider',
        amount: riderNetEarnings,
        admin_commission_amount: adminCommission,
        type: 'credit-earning',
        status: 'completed',
        reason: 'added to total earning',
        currency: 'INR',
        payment_id: 'pay_' + randomBytes(10).toString('hex').substring(0, 14),
      };
      await this.walletService.updateBalance(AddTotalEarningBody, user);
      // ------------------ NEW WALLET DEDUCTION LOGIC END ------------------

      const parcel_id = new mongoose.Types.ObjectId(
        updateParcelOrderDto.parcel_id,
      );
      let data: any = await this.Order.findOneAndUpdate(
        { _id: parcel_id },
        { status: 'completed', admin_commission_amount: adminCommission || 0 },
        { new: true },
      );
      //  console.log('✅ Order status updated to completed');

      this.location.server.emit('remove-tracking-id', {
        user_id: data.rider_id,
        order_id: data._id,
      });

      const customer = await this.customerModel.findOne({
        _id: new mongoose.Types.ObjectId(data.customer_id),
      });

      data.vehicle_info = rider_data.vehicle_info;

      // console.log('📦 Order Notification Payload:', {
      //   status: data.status,
      //   order_type: data.order_type,
      // });

      // ✅ Dynamic Notification
      let notificationTitle = '';
      let notificationBody = '';

      if (data.order_type === 'parcel') {
        if (data.status === 'completed') {
          notificationTitle = 'Parcel order delivered';
          notificationBody = 'Your parcel order has been delivered.';
        } else if (data.status === 'deleted') {
          notificationTitle = 'Parcel order cancelled';
          notificationBody = 'Your parcel order has been cancelled.';
        } // Add others as needed
      } else {
        if (data.status === 'completed') {
          notificationTitle = 'Ride order delivered';
          notificationBody = 'Your ride order has been delivered.';
        } else if (data.status === 'deleted') {
          notificationTitle = 'Ride order cancelled';
          notificationBody = 'Your ride order has been cancelled.';
        } // Add others as needed
      }

      const message: any = {
        notification: {
          title: notificationTitle,
          body: notificationBody,
        },
        token: customer.fcm_token,
        data: { notification_data: JSON.stringify(data), route: 'dropped' },
        //  android: { priority: 'high' },
        android: {
          priority: 'high',
          notification: {
            icon: 'ic_launcher',
            color: '#FF5733', // Optional, sets the color of the icon
          },
        },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              alert: { title: notificationTitle, body: notificationBody },
              'content-available': 1,
            },
          },
        },
      };

      // console.log('📲 Sending FCM notification to customer...');
      // await this.firebaseCustomer.messaging().send(message);
      try {
        await this.firebaseCustomer.messaging().send(message);
        // console.log(`✅ Notification sent to customer ${customer._id}`);
      } catch (err) {
        console.error(
          `❌ Notification error for customer ${customer._id}:`,
          err.message || err,
        );

        if (err.code === 'messaging/registration-token-not-registered') {
          await this.customerModel.updateOne(
            { _id: customer._id },
            { $unset: { fcm_token: '' } },
          );
          console.log(
            `🧹 Removed invalid FCM token for customer ${customer._id}`,
          );
        }
      }

      if (data.status === 'completed' && user.user_type === 'rider') {
        const rider = await this.riderModel.findOne({
          _id: new mongoose.Types.ObjectId(data.rider_id),
        });
        return rider?.toObject() || null; // return only rider data
      }
      console.log(data, ' hi this is the data ');
      return data;
    }
  }

  async getRemainingDistence(lat1, lng1, lat2, lng2) {
    let data = await getDistance(lat1, lng1, lat2, lng2);
    return Math.round(data);
  }

  async RateToRider(ratingToRiderDto: any, customer_id) {
    return await this.Order.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(ratingToRiderDto.parcel_id),
        customer_id: new mongoose.Types.ObjectId(customer_id),
        rider_id: new mongoose.Types.ObjectId(ratingToRiderDto.rider_id),
        rating_to_rider: null,
      },
      { $set: { ...ratingToRiderDto } },
      { new: true },
    );
  }

  async findRiderInRange(findRiderDto: FindRiderDto) {
    // Update minimal fields; do not touch createdAt
    const order = await this.Order.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(findRiderDto.parcel_id) },
      {
        $set: {
          payment_mode: findRiderDto.payment_mode,
          total_amount: findRiderDto.total_amount,
          status: 'find-rider',
          updatedAt: new Date(),
        },
      },
      { new: true },
    );

    if (!order) {
      throw new Error('Order not found');
    }

    // Query only eligible riders from DB; avoid loading all riders and busy-waiting
    const eligibleRiders = await this.riderModel
      .find({
        is_online: true,
        availability_status: 'available',
        is_deleted: false,
        is_blocked: false,
        is_suspended: false,
        'current_location.lat': { $ne: null },
        'current_location.lng': { $ne: null },
      })
      .select({ current_location: 1 })
      .limit(200)
      .lean();

    const originLat = Number(findRiderDto?.geo_location?.lat);
    const originLng = Number(findRiderDto?.geo_location?.lng);
    const withinKm = (km) => (r) =>
      this.haversineDistance(
        String(originLat),
        String(originLng),
        r?.current_location?.lat || '0',
        r?.current_location?.lng || '0',
      ) <= km;

    const toOutput = (r) => ({
      rider_id: r._id,
      geo_location: r.current_location || { lat: null, lng: null },
      total_amount: order.total_amount,
    });

    const sortByDistanceAsc = (a, b) => {
      const da = this.haversineDistance(
        String(originLat),
        String(originLng),
        a?.current_location?.lat || '0',
        a?.current_location?.lng || '0',
      );
      const db = this.haversineDistance(
        String(originLat),
        String(originLng),
        b?.current_location?.lat || '0',
        b?.current_location?.lng || '0',
      );
      return da - db;
    };

    let shortlisted = eligibleRiders.filter(withinKm(5));
    if (shortlisted.length === 0) {
      shortlisted = eligibleRiders.filter(withinKm(10));
    }
    shortlisted.sort(sortByDistanceAsc);
    const foundRiders = shortlisted.slice(0, 20).map(toOutput);

    if (foundRiders.length > 0) {
      const firstRider = foundRiders[0];
      const userLat = parseFloat(firstRider?.geo_location?.lat) || 0;
      const userLon = parseFloat(firstRider?.geo_location?.lng) || 0;
      const userId = firstRider?.rider_id || 'default_user_id';

      this.locationGateway.emitNearbyRiders(
        userId,
        userLat,
        userLon,
        foundRiders,
      );
    } else {
      this.locationGateway.emitNearbyRiders('no_riders', 0, 0, []);
    }

    // Fire-and-forget: notify nearby riders without blocking the response
    this.notifyNearbyRidersInBackground(order._id, order.order_type);

    return foundRiders;
  }

  // Helper function to filter riders within a radius
  private async findRidersWithinRadius(
    riders,
    findRiderDto,
    radius,
    totalAmount,
  ) {
    const output = await Promise.all(
      riders.map(async (data) => {
        let dst = this.haversineDistance(
          findRiderDto.geo_location.lat,
          findRiderDto.geo_location.lng,
          data?.current_location?.lat || '0',
          data?.current_location?.lng || '0',
        );
        if (dst <= radius) {
          return {
            rider_id: data._id,
            geo_location: data.current_location || { lat: null, lng: null },
            total_amount: totalAmount,
          };
        }
      }),
    );

    return output.filter(Boolean); // Remove undefined values
  }

  // new-code Utility function to add delay
  private delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  haversineDistance(
    lat1: string,
    lon1: string,
    lat2: string,
    lon2: string,
  ): number {
    const R = 6371; // Radius of the Earth in km
    const dLat = this.toRadians(Number(lat2) - Number(lat1));
    const dLon = this.toRadians(Number(lon2) - Number(lon1));
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(Number(lat1))) *
        Math.cos(this.toRadians(Number(lat2))) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  }
  toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  // Non-blocking notification sender; intentionally not awaited by caller
  private async notifyNearbyRidersInBackground(
    orderId: any,
    orderType: string,
  ) {
    try {
      const orderDoc = await this.Order.findById(orderId).lean();
      if (!orderDoc) return;

      const senderLocation = orderDoc?.sender_address?.geo_location;
      if (!senderLocation?.lat || !senderLocation?.lng) return;

      const senderLat = Number(senderLocation.lat);
      const senderLng = Number(senderLocation.lng);
      if (Number.isNaN(senderLat) || Number.isNaN(senderLng)) return;

      const onlineRiders = await this.riderModel
        .find({
          is_online: true,
          availability_status: 'available',
          is_deleted: false,
          is_blocked: false,
          is_suspended: false,
          fcm_token: { $ne: null },
          'current_location.lat': { $ne: null },
          'current_location.lng': { $ne: null },
        })
        .select({ current_location: 1, fcm_token: 1 })
        .limit(300)
        .lean();

      const meters = (km: number) => km * 1000;
      const withinMeters = (r, m) => {
        const rLat = Number(r?.current_location?.lat);
        const rLng = Number(r?.current_location?.lng);
        if (Number.isNaN(rLat) || Number.isNaN(rLng)) return false;
        const dKm = this.haversineDistance(
          String(senderLat),
          String(senderLng),
          String(rLat),
          String(rLng),
        );
        return dKm * 1000 <= m;
      };

      // Try 1km first; if none, expand to 3km
      let candidates = onlineRiders.filter((r) => withinMeters(r, meters(1)));
      if (candidates.length === 0) {
        candidates = onlineRiders.filter((r) => withinMeters(r, meters(5)));
      }

      if (candidates.length === 0) return;

      const getNotificationContent = (t: string) => {
        switch (t) {
          case 'parcel':
            return {
              title: '📦 New Parcel Order Request',
              body: 'A new parcel order is pending and needs a rider.',
            };
          case 'ride':
            return {
              title: '🚕 New Ride Request',
              body: 'A new ride request is waiting for a nearby rider.',
            };
          default:
            return {
              title: '📢 New Order Request',
              body: 'A new order is waiting for your response.',
            };
        }
      };

      const { title, body } = getNotificationContent(orderType);
      const payloadOrder = await this.Order.findById(orderId).lean();
      const messages = candidates.slice(0, 50).map((r) => ({
        notification: { title, body },
        token: r.fcm_token,
        data: {
          notification_data: JSON.stringify(payloadOrder),
          route: 'homeRefresh',
        },
        android: {
          priority: 'high',
          ttl: 60 * 1000,
          notification: { icon: 'ic_launcher', color: '#FF5733' },
        },
        apns: {
          headers: {
            'apns-priority': '10',
            'apns-expiration': `${Math.floor(Date.now() / 1000) + 60}`,
          },
          payload: { aps: { alert: { title, body }, 'content-available': 1 } },
        },
      }));

      const results = await Promise.allSettled(
        messages.map((m) => this.firebaseRider.messaging().send(m)),
      );

      // Clean invalid tokens
      await Promise.all(
        results.map(async (res, idx) => {
          if (
            res.status === 'rejected' &&
            (res.reason?.code ===
              'messaging/registration-token-not-registered' ||
              res.reason?.errorInfo?.code ===
                'messaging/registration-token-not-registered')
          ) {
            const riderId = candidates[idx]?._id;
            if (riderId) {
              await this.riderModel.findByIdAndUpdate(riderId, {
                $unset: { fcm_token: '' },
              });
            }
          }
        }),
      );
    } catch (e) {
      // swallow errors - background path
    }
  }

  async OrderInProcess(user) {
    if (user.user_type == 'customer') {
      return await this.Order.find({
        customer_id: new mongoose.Types.ObjectId(user.id),
        status: { $nin: ['pending', 'completed'] },
      }).select(
        '-createdAt -updatedAt -rejected_by_riders -parcel_otp  -reason_of_cancellation -rating_to_rider -rating_review',
      );
    }
    if (user.user_type == 'rider') {
      return await this.Order.find({
        rider_id: new mongoose.Types.ObjectId(user.id),
        status: { $nin: ['pending', 'completed'] },
      }).select(
        '-createdAt -updatedAt -rejected_by_riders -parcel_otp  -reason_of_cancellation -rating_to_rider -rating_review',
      );
    }
    return null;
  }
  async acceptedParcelInfo(parcel_id, user) {
    return await this.Order.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(parcel_id),
          customer_id: new mongoose.Types.ObjectId(user),
          status: 'accepted',
        },
      },
      {
        $lookup: {
          from: 'riders',
          localField: 'rider_id',
          foreignField: '_id',
          as: 'rider',
        },
      },
      {
        $project: {
          _id: 1,
          weight: 1,
          type: 1,
          quanity: 1,
          sender_address: 1,
          receiver_address: 1,
          billing_detail: 1,
          total_amount: 1,
          order_type: 1,
          rider: {
            name: 1,
            email: 1,
            phone: 1,
            vehicle_info: 1,
          },
        },
      },
    ]);
  }

  /*****Match otp for sender and receiver and update status of order and rider ******** */

  // async matchOtp(user_id: any, matchOtpDto: any) {
  //   const parcelId = new mongoose.Types.ObjectId(matchOtpDto.parcel_id);
  //   const riderId = new mongoose.Types.ObjectId(user_id);
  //   const otpValue = matchOtpDto.otp.toString().trim();

  //   // Validate OTP type early
  //   if (matchOtpDto.type !== 'sender_otp' && matchOtpDto.type !== 'receiver_otp') {
  //     return 'WRONG';
  //   }

  //   // Fetch order document with lean() for better performance
  //   const orderDoc = await this.Order.findOne({
  //     _id: parcelId,
  //     rider_id: riderId,
  //   }).lean();

  //   if (!orderDoc) {
  //     return 'NOT_MATCHED';
  //   }

  //   // Extract and validate OTP
  //   const storedOtp = matchOtpDto.type === 'sender_otp'
  //     ? orderDoc.parcel_otp?.sender_otp
  //     : orderDoc.parcel_otp?.receiver_otp;

  //   const storedOtpStr = storedOtp ? storedOtp.toString().trim() : null;

  //   if (storedOtpStr !== otpValue) {
  //     return 'NOT_MATCHED';
  //   }

  //   // Handle sender_otp (pickup)
  //   if (matchOtpDto.type === 'sender_otp') {
  //     // Update order and fetch customer/rider in parallel for faster response
  //     const [updatedOrder, customer, rider] = await Promise.all([
  //       this.Order.findOneAndUpdate(
  //         { _id: parcelId, rider_id: riderId },
  //         {
  //           $set: {
  //             status: 'picked',
  //             customer_pickup_time: new Date(),
  //             tracking_id: Math.random().toString(36).substring(2, 8).toUpperCase(),
  //           },
  //         },
  //         { new: true },
  //       ).select('-rejected_by_riders -parcel_otp').lean(),
  //       this.customerModel.findById(orderDoc.customer_id).lean(),
  //       this.riderModel.findById(riderId).lean(),
  //     ]);

  //     const ndata: any = { ...updatedOrder };
  //     ndata.route = 'picked';
  //     ndata.rider = {
  //       _id: rider._id,
  //       name: rider.name,
  //       email: rider.email,
  //       phone: rider.phone,
  //       availability_status: rider.availability_status,
  //       profile_pic: rider.profile_pic,
  //       geo_location: rider.current_location,
  //       vehicle_info: rider.vehicle_info,
  //     };

  //     // Determine notification content
  //     let notificationTitle = 'Order Picked';
  //     let notificationBody = 'Your order has been picked by the rider.';

  //     if (orderDoc.order_type === 'ride') {
  //       notificationTitle = 'Ride Picked';
  //       notificationBody = 'Your ride has been picked by the rider.';
  //     } else if (orderDoc.order_type === 'parcel') {
  //       notificationTitle = orderDoc.secure ? 'Parcel Delivered' : 'Parcel Picked';
  //       notificationBody = orderDoc.secure
  //         ? 'Your parcel has been delivered by the rider.'
  //         : 'Your parcel has been picked by the rider.';
  //     }

  //     const message = {
  //       notification: { title: notificationTitle, body: notificationBody },
  //       token: customer.fcm_token,
  //       data: {
  //         notification_data: JSON.stringify(ndata),
  //         route: 'picked',
  //       },
  //       android: { priority: 'high' },
  //       apns: {
  //         headers: { 'apns-priority': '10' },
  //         payload: {
  //           aps: {
  //             alert: { title: notificationTitle, body: notificationBody },
  //             'content-available': 1,
  //           },
  //         },
  //       },
  //     };

  //     // Send notification without blocking response (fire and forget)
  //     this.firebaseCustomer.messaging().send(message).catch(async (err) => {
  //       console.error(`Notification error for customer ${customer._id}:`, err.message || err);
  //       if (err.code === 'messaging/registration-token-not-registered') {
  //         await this.customerModel.updateOne(
  //           { _id: customer._id },
  //           { $unset: { fcm_token: '' } },
  //         );
  //       }
  //     });

  //     return ndata;
  //   }

  //   // Handle receiver_otp (delivery)
  //   if (matchOtpDto.type === 'receiver_otp') {
  //     const updatedOrder = await this.Order.findOneAndUpdate(
  //       { _id: parcelId, rider_id: riderId },
  //       { $set: { status: 'completed' } },
  //       { new: true },
  //     ).select('-rejected_by_riders -parcel_otp').lean();

  //     // Execute payout, rider availability update, customer and rider fetch in parallel
  //     const riderAvailableDto = new RiderAvailableDto();
  //     riderAvailableDto.availability_status = 'available';

  //     const [, riderData, customer, rider] = await Promise.all([
  //       this.handleRiderPayoutAndDeduction(updatedOrder, { id: user_id }),
  //       this.riderService.updateRiderAvailability(riderAvailableDto, user_id),
  //       this.customerModel.findById(orderDoc.customer_id).lean(),
  //       this.riderModel.findById(riderId).lean(),
  //     ]);

  //     const ndata: any = { ...updatedOrder };
  //     ndata.route = 'dropped';
  //     ndata.vehicle_info = riderData.vehicle_info;

  //     const message = {
  //       notification: {
  //         title: 'Order Delivered',
  //         body: 'Your order is delivered',
  //       },
  //       token: customer.fcm_token,
  //       data: {
  //         notification_data: JSON.stringify(ndata),
  //         route: 'dropped',
  //       },
  //       android: { priority: 'high' },
  //       apns: {
  //         headers: { 'apns-priority': '10' },
  //         payload: {
  //           aps: {
  //             alert: {
  //               title: 'Order Delivered',
  //               body: 'Your order is delivered',
  //             },
  //             'content-available': 1,
  //           },
  //         },
  //       },
  //     };

  //     // Send notification without blocking response (fire and forget)
  //     this.firebaseCustomer.messaging().send(message).catch(async (err) => {
  //       console.error(`Notification error for customer ${customer._id}:`, err.message || err);
  //       if (err.code === 'messaging/registration-token-not-registered') {
  //         await this.customerModel.updateOne(
  //           { _id: customer._id },
  //           { $unset: { fcm_token: '' } },
  //         );
  //       }
  //     });

  //     return rider || null;
  //   }

  //   return 'WRONG';
  // }

  async matchOtp(user_id: any, matchOtpDto: any) {
    const start = Date.now();
    try {
      const parcelId = new mongoose.Types.ObjectId(matchOtpDto.parcel_id);
      const riderId = new mongoose.Types.ObjectId(user_id);
      const otpValue = matchOtpDto.otp.toString().trim();
      const type = matchOtpDto.type;

      // ✅ Fetch order only once with minimal projection
      const orderDoc = await this.Order.findOne(
        { _id: parcelId, rider_id: riderId },
        {
          _id: 1,
          parcel_otp: 1,
          order_type: 1,
          customer_id: 1,
          secure: 1,
          rider_id: 1,
        },
      ).lean();

      if (!orderDoc) return 'NOT_MATCHED';

      const storedOtp =
        type === 'sender_otp'
          ? orderDoc.parcel_otp?.sender_otp?.toString().trim()
          : type === 'receiver_otp'
            ? orderDoc.parcel_otp?.receiver_otp?.toString().trim()
            : null;

      if (!storedOtp || storedOtp !== otpValue) return 'NOT_MATCHED';

      // ✅ Process OTP type
      if (type === 'sender_otp') {
        const [updatedOrder, rider, customer] = await Promise.all([
          this.Order.findOneAndUpdate(
            { _id: parcelId, rider_id: riderId },
            {
              $set: {
                status: 'picked',
                customer_pickup_time: new Date(),
                tracking_id: Math.random()
                  .toString(36)
                  .substring(2, 8)
                  .toUpperCase(),
              },
            },
            { new: true, projection: { parcel_otp: 0, rejected_by_riders: 0 } },
          ).lean(),
          this.riderModel
            .findById(riderId)
            .select(
              'name email phone availability_status profile_pic current_location vehicle_info',
            )
            .lean(),
          this.customerModel
            .findById(orderDoc.customer_id)
            .select('fcm_token name')
            .lean(),
        ]);

        if (!updatedOrder) return 'NOT_MATCHED';

        const ndata = { ...updatedOrder, rider, route: 'picked' };

        // ✅ Fire notification asynchronously (don’t block response)
        this.sendFcmToCustomer(
          customer,
          orderDoc.order_type,
          orderDoc.secure,
          ndata,
          'picked',
        );

        console.log(`✅ matchOtp (sender_otp) done in ${Date.now() - start}ms`);
        return ndata;
      }

      if (type === 'receiver_otp') {
        const updatedOrder = await this.Order.findOneAndUpdate(
          { _id: parcelId, rider_id: riderId },
          { $set: { status: 'completed' } },
          { new: true, projection: { parcel_otp: 0, rejected_by_riders: 0 } },
        ).lean();

        if (!updatedOrder) return 'NOT_MATCHED';

        // ✅ Parallel actions for faster processing
        const [customer, riderData] = await Promise.all([
          this.customerModel
            .findById(updatedOrder.customer_id)
            .select('fcm_token name')
            .lean(),
          this.riderService.updateRiderAvailability(
            { availability_status: 'available' },
            user_id,
          ),
        ]);

        // ✅ Background payout handling
        this.handleRiderPayoutAndDeduction(updatedOrder, { id: user_id }).catch(
          console.error,
        );

        const ndata = {
          ...updatedOrder,
          route: 'dropped',
          vehicle_info: riderData.vehicle_info,
        };

        // ✅ Fire notification asynchronously
        this.sendFcmToCustomer(
          customer,
          updatedOrder.order_type,
          orderDoc.secure,
          ndata,
          'dropped',
        );

        console.log(
          `✅ matchOtp (receiver_otp) done in ${Date.now() - start}ms`,
        );
        return this.riderModel.findById(riderId).lean();
      }

      return 'WRONG';
    } catch (error) {
      console.error('❌ Error in matchOtp:', error.message);
      throw new InternalServerErrorException({
        statusCode: 500,
        status: 'error',
        message: error.message || 'An error occurred while matching OTP.',
      });
    }
  }

  /**
   * ✅ Reusable helper to send FCM notifications asynchronously
   */
  private async sendFcmToCustomer(customer, orderType, secure, ndata, route) {
    if (!customer?.fcm_token) return;

    let title = '';
    let body = '';

    if (route === 'picked') {
      if (orderType === 'ride') {
        title = 'Ride Picked';
        body = 'Your ride has been picked by the rider.';
      } else if (orderType === 'parcel') {
        title = secure ? 'Parcel Delivered' : 'Parcel Picked';
        body = secure
          ? 'Your parcel has been delivered by the rider.'
          : 'Your parcel has been picked by the rider.';
      } else {
        title = 'Order Picked';
        body = 'Your order has been picked by the rider.';
      }
    } else if (route === 'dropped') {
      title = 'Order Delivered';
      body = 'Your order is delivered.';
    }

    const message = {
      notification: { title, body },
      token: customer.fcm_token,
      data: { notification_data: JSON.stringify(ndata), route },
      android: { priority: 'high' },
      apns: {
        headers: { 'apns-priority': '10' },
        payload: { aps: { alert: { title, body }, 'content-available': 1 } },
      },
    };

    // Fire without awaiting → doesn’t block response
    this.firebaseCustomer
      .messaging()
      .send(message)
      .then(() => console.log(`✅ Notification sent to ${customer._id}`))
      .catch(async (err) => {
        console.error(`❌ FCM error for ${customer._id}: ${err.message}`);
        if (err.code === 'messaging/registration-token-not-registered') {
          await this.customerModel.updateOne(
            { _id: customer._id },
            { $unset: { fcm_token: '' } },
          );
        }
      });
  }

  /* Vicky's code start here */
  /* common function to deduct amount for rider */
  // async handleRiderPayoutAndDeduction(order: any, user: any) {
  //   const billing = order.billing_detail || {};
  //   const deliveryFee = billing.delivery_fee || 0;
  //   const platformFee = billing.platform_fee || 0;
  //   const gstFee = billing.gst_fee || 0;
  //   const deductionAmount = platformFee + gstFee;
  //   const totalAmount = order.total_amount || 0;
  //   const riderId = order.rider_id;
  //   const parcel_id = new mongoose.Types.ObjectId(order._id);

  //   const generatePaymentId = () => {
  //     return 'pay_' + randomBytes(10).toString('hex').substring(0, 14);
  //   };

  //   console.log('💰 Starting payment deduction and payout process');
  //   console.log('💰 Order details:', {
  //     orderId: order._id,
  //     totalAmount,
  //     deductionAmount,
  //     riderId: user.id,
  //   });

  //   // ✅ Count rider's completed/rejected orders
  //   const totalOrders = await this.Order.countDocuments({
  //     rider_id: user.id,
  //     status: { $in: ['completed', 'rejected'] },
  //   });
  //   // console.log('📦 Rider order count:', totalOrders);

  //   const skipWalletDeduction = totalOrders < 15;

  //   // 1. Handle wallet deduction (if not in first 15 orders)
  //   if (!skipWalletDeduction) {
  //     const checkSufficientBalance = await this.walletModel.findOne({
  //       created_by: riderId,
  //     });
  //     //   console.log('💰 Rider wallet found:', checkSufficientBalance);

  //     if (
  //       !checkSufficientBalance ||
  //       checkSufficientBalance.balance < deductionAmount
  //     ) {
  //       throw new HttpException(
  //         'Insufficient balance in rider wallet',
  //         HttpStatus.BAD_REQUEST,
  //       );
  //     }

  //     // Check for existing deduction transaction
  //     const existingDebitTxn = await this.walletModel.findOne({
  //       'transaction_history.reason':
  //         'deducted deliveryFee, platform_fee and gst',
  //       'transaction_history.type': 'debit',
  //       created_by: user.id,
  //     });

  //     if (!existingDebitTxn) {
  //       const debitPaymentId = generatePaymentId();
  //       const walletDebitBody: UpdateWalletDto = {
  //         created_by: user.id,
  //         user_type: 'rider',
  //         amount: deductionAmount,
  //         type: 'debit',
  //         status: 'completed',
  //         reason: 'deducted deliveryFee, platform_fee and gst',
  //         currency: 'INR',
  //         payment_id: debitPaymentId,
  //       };

  //       // Call wallet service with proper user_details structure
  //       await this.walletService.updateBalance(walletDebitBody, {
  //         user_type: 'rider',
  //         id: user.id,
  //         payment_id: debitPaymentId,
  //       });
  //       console.log('✅ Rider wallet debited');
  //     } else {
  //       console.warn('⚠️ Duplicate wallet deduction prevented');
  //     }
  //   } else {
  //     console.log(
  //       '🟡 Wallet deduction skipped for early rider (first 3 orders)',
  //     );
  //   }

  //   // 2. Calculate net earnings
  //   const riderNetEarnings = skipWalletDeduction
  //     ? totalAmount
  //     : totalAmount - deductionAmount;

  //   // 3. Create payment records
  //   function generateRazorpayOrderId(): string {
  //     const randomString = Math.random().toString(36).substring(2, 18);
  //     return `order_${randomString}`;
  //   }

  //   const PaymentOrder = new this.paymentOrderModel({
  //     order_id: generateRazorpayOrderId(),
  //     razorpay_payment_id: '',
  //     amount: totalAmount,
  //     currency: 'INR',
  //     receipt: `order_${Date.now()}`,
  //     status: 'pending',
  //   });
  //   await PaymentOrder.save();
  //   console.log('✅ Payment order created');

  //   const earningPaymentId = generatePaymentId();
  //   const payment = new this.paymentModel({
  //     order_id: PaymentOrder.order_id,
  //     razorpay_payment_id: earningPaymentId,
  //     amount: PaymentOrder.amount,
  //     currency: 'INR',
  //     status: 'completed',
  //   });
  //   await payment.save();
  //   console.log('✅ Internal payment record saved');

  //   // Update payment order status
  //   const paymentOrder = await this.paymentOrderModel.findOne({
  //     order_id: payment.order_id,
  //   });

  //   if (!paymentOrder) {
  //     throw new BadRequestException('Payment record not found');
  //   }

  //   paymentOrder.razorpay_payment_id = payment.razorpay_payment_id;
  //   paymentOrder.status = 'completed';
  //   await paymentOrder.save();
  //   console.log('✅ Razorpay order marked completed');

  //   // 4. Credit rider earnings
  //   const AddTotalEarningBody: UpdateWalletDto = {
  //     created_by: user.id,
  //     user_type: 'rider',
  //     amount: riderNetEarnings,
  //     type: 'credit-earning',
  //     status: 'completed',
  //     reason: 'added to total earning',
  //     currency: 'INR',
  //     payment_id: earningPaymentId,
  //   };

  //   // Call wallet service with proper user_details structure for earnings
  //   await this.walletService.updateBalance(AddTotalEarningBody, {
  //     user_type: 'rider',
  //     id: user.id,
  //     parcel_id: parcel_id,
  //     payment_id: earningPaymentId,
  //   });
  //   console.log('✅ Rider earnings credited to wallet');

  //   // 5. Update order status to completed
  //   let data: any = await this.Order.findOneAndUpdate(
  //     { _id: parcel_id },
  //     { status: 'completed' },
  //     { new: true },
  //   );
  //   console.log('✅ Order status updated to completed');

  //   // 6. Emit socket event
  //   this.location.server.emit('remove-tracking-id', {
  //     user_id: data.rider_id,
  //     order_id: data._id,
  //   });

  //   console.log(
  //     '📦 Payment deduction and payout completed for order:',
  //     data._id,
  //   );
  //   console.log('💰 Final summary:', {
  //     totalAmount,
  //     deductionAmount: skipWalletDeduction ? 0 : deductionAmount,
  //     riderNetEarnings,
  //     skipWalletDeduction,
  //   });
  // }
  async handleRiderPayoutAndDeduction(order: any, user: any) {
    const billing = order.billing_detail || {};
    const deliveryFee = billing.delivery_fee || 0;
    const platformFee = billing.platform_fee || 0;
    const gstFee = billing.gst_fee || 0;
    const totalAmount = order.total_amount || 0;
    const riderId = order.rider_id;
    const parcel_id = new mongoose.Types.ObjectId(order._id);

    const generatePaymentId = () =>
      'pay_' + randomBytes(10).toString('hex').substring(0, 14);

    console.log('💰 Starting payment deduction and payout process');
    console.log('📦 Order details:', {
      orderId: order._id,
      totalAmount,
      platformFee,
      gstFee,
    });

    // ✅ Count rider's completed/rejected orders
    const totalOrders = await this.Order.countDocuments({
      rider_id: user.id,
      status: { $in: ['completed', 'rejected'] },
    });
    console.log(`📊 Rider has completed/rejected orders: ${totalOrders}`);

    // Initialize deductions
    let riderDeduction = 0;
    let adminCommission = 0;

    const getServiceConfig = await this.contactModel
      .findOne()
      .select(
        '_id max_delivery_distance_km min_balance_required max_free_rides',
      )
      .lean()
      .exec();

    // Extract max_free_rides with fallback
    const maxFreeRides = getServiceConfig?.max_free_rides || 15;

    if (totalOrders < maxFreeRides) {
      // Case 1: Rider < 15 orders → deduct only GST + Platform Fee
      riderDeduction = platformFee + gstFee;
      console.log(
        `🟡 Rider <15 orders: Deducting GST+Platform=${riderDeduction}, Admin Commission=0`,
      );
    } else {
      // Case 2: Rider >= 15 orders → deduct GST + Platform + Admin Commission
      riderDeduction = platformFee + gstFee;

      const getOrderWiseAdminCommission = await this.distanceRateModel
        .findOne({ distance_rate_type: order.order_type.toLowerCase() })
        .lean();

      if (getOrderWiseAdminCommission?.admin_commission_percent) {
        adminCommission =
          (totalAmount * getOrderWiseAdminCommission.admin_commission_percent) /
          100;
        console.log(
          `🧾 Rider >=15 orders: Deduct GST+Platform=${riderDeduction}, Admin Commission=${adminCommission} (from DB)`,
        );
      } else {
        adminCommission = totalAmount * 0.05; // default 5%
        console.log(
          `🧾 Rider >=15 orders: Deduct GST+Platform=${riderDeduction}, Admin Commission=${adminCommission} (default 5%)`,
        );
      }
    }

    // ✅ Wallet Balance Check
    const checkSufficientBalance = await this.walletModel.findOne({
      created_by: riderId,
    });
    if (
      !checkSufficientBalance ||
      checkSufficientBalance.balance < riderDeduction
    ) {
      throw new HttpException(
        'Insufficient balance in rider wallet for deduction',
        HttpStatus.BAD_REQUEST,
      );
    }

    // ✅ Deduct rider wallet
    const deductionPaymentId = generatePaymentId();
    const walletUpdateBody: UpdateWalletDto = {
      created_by: user.id,
      user_type: 'rider',
      amount: riderDeduction,
      admin_commission_amount: adminCommission,
      type: 'debit',
      status: 'completed',
      reason:
        totalOrders < maxFreeRides
          ? 'deducted platform_fee and GST (first 15 orders)'
          : 'deducted platform_fee + GST + admin commission',
      currency: 'INR',
      payment_id: deductionPaymentId,
    };

    await this.walletService.updateBalance(walletUpdateBody, {
      user_type: 'rider',
      id: user.id,
      payment_id: deductionPaymentId,
    });
    console.log('✅ Rider wallet debited successfully');

    // ✅ Rider Net Earnings
    const riderNetEarnings = totalAmount - riderDeduction - adminCommission;
    // console.log(
    //   `💰 Rider net earnings after deduction and admin commission: ${riderNetEarnings}`,
    // );

    // 1. Create internal payment order
    const PaymentOrder = new this.paymentOrderModel({
      order_id: generatePaymentId(),
      razorpay_payment_id: '',
      amount: totalAmount,
      currency: 'INR',
      receipt: `order_${Date.now()}`,
      status: 'pending',
    });
    await PaymentOrder.save();
    console.log(`✅ Payment order created: ${PaymentOrder.order_id}`);

    // 2. Create internal payment record
    const earningPaymentId = generatePaymentId();
    const payment = new this.paymentModel({
      order_id: PaymentOrder.order_id,
      razorpay_payment_id: earningPaymentId,
      amount: PaymentOrder.amount,
      currency: 'INR',
      status: 'completed',
    });
    await payment.save();
    console.log(`✅ Internal payment record saved: ${payment._id}`);

    // Update payment order
    PaymentOrder.razorpay_payment_id = payment.razorpay_payment_id;
    PaymentOrder.status = 'completed';
    await PaymentOrder.save();
    console.log(`✅ Razorpay order marked completed: ${PaymentOrder.order_id}`);

    // 3. Credit rider earnings
    const AddTotalEarningBody: UpdateWalletDto = {
      created_by: user.id,
      user_type: 'rider',
      amount: riderNetEarnings,
      admin_commission_amount: adminCommission,
      type: 'credit-earning',
      status: 'completed',
      reason: 'added to total earning',
      currency: 'INR',
      payment_id: earningPaymentId,
    };

    await this.walletService.updateBalance(AddTotalEarningBody, {
      user_type: 'rider',
      id: user.id,
      parcel_id,
      payment_id: earningPaymentId,
    });
    console.log('✅ Rider earnings credited to wallet');

    // 4. Update order status
    const data = await this.Order.findOneAndUpdate(
      { _id: parcel_id },
      { status: 'completed', admin_commission_amount: adminCommission },
      { new: true },
    );
    console.log('✅ Order status updated to completed');

    // 5. Emit socket event
    this.location.server.emit('remove-tracking-id', {
      user_id: data.rider_id,
      order_id: data._id,
    });

    console.log(
      '📦 Payment deduction and payout completed for order:',
      data._id,
    );
    console.log('💰 Final summary:', {
      totalAmount,
      riderDeduction,
      adminCommission,
      riderNetEarnings,
      totalOrders,
    });
  }

  async updateParcelPrice(order_id, user_id, amount) {
    return await this.Order.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(order_id),
        customer_id: new mongoose.Types.ObjectId(user_id),
      },
      {
        $set: { total_amount: amount },
      },
      {
        new: true,
      },
    );
  }
  // async TrackOrders(user_id, order_id,tracking_id){
  //    this.Order.find({
  //     "_id":new mongoose.Types.ObjectId(user_id),
  //     ""
  //    })
  // }
  async deleteOldOrders() {
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
    // console.log('Checking for orders older than:', sixHoursAgo);

    // First, find all orders that match
    const oldOrders = await this.Order.find({
      status: { $in: ['find-rider', 'pending'] },
      createdAt: { $lte: sixHoursAgo },
    });

    //   console.log(`Found ${oldOrders.length} old orders`);

    // Then update their status to 'deleted'
    const updateResult = await this.Order.updateMany(
      {
        status: { $in: ['find-rider', 'pending'] },
        createdAt: { $lte: sixHoursAgo },
      },
      {
        $set: { status: 'deleted' },
      },
    );

    //   console.log(`Marked ${updateResult.modifiedCount} orders as deleted`);

    return { updatedCount: updateResult.modifiedCount };
  }

  async getNoCompletedOrderDetails(orderId: string): Promise<any> {
    const order = await this.Order.findOne({
      _id: orderId,
      status: { $ne: 'completed' }, // Only fetch if not completed
    }).lean();

    if (!order) {
      throw new Error('Order not found or already completed');
    }

    return order;
  }

  async calculateDistanceAndETA(
    sender_lat: string,
    sender_lng: string,
    receiver_lat: string,
    receiver_lng: string,
  ): Promise<{
    distanceKm: string;
    duration: string;
  }> {
    const distance = this.getDistance(
      sender_lat,
      sender_lng,
      receiver_lat,
      receiver_lng,
    );

    const etaSeconds = this.getETA(distance);
    const etaFormatted = this.formatETA(etaSeconds);

    return {
      distanceKm: (distance / 1000).toFixed(2),
      duration: etaFormatted,
    };
  }

  private getDistance(lat1: string, lng1: string, lat2: string, lng2: string) {
    const R = 6371000; // meters
    const φ1 = (parseFloat(lat1) * Math.PI) / 180;
    const φ2 = (parseFloat(lat2) * Math.PI) / 180;
    const Δφ = ((parseFloat(lat2) - parseFloat(lat1)) * Math.PI) / 180;
    const Δλ = ((parseFloat(lng2) - parseFloat(lng1)) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) ** 2 +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private getETA(distanceMeters: number) {
    const averageSpeed = 8.33; // meters/sec (~30 km/h)
    return Math.round(distanceMeters / averageSpeed);
  }

  private formatETA(seconds: number) {
    if (seconds < 60) {
      return `${seconds} second${seconds !== 1 ? 's' : ''}`;
    }
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes} min ${remainingSeconds} second${remainingSeconds !== 1 ? 's' : ''}`;
  }

  async getOrderArrivedUpdated(order_id: string, lat: number, lng: number) {
    try {
      const order = await this.Order.findById(order_id);
      if (!order || !order.receiver_address?.geo_location) {
        console.error('Order not found or destination missing');
        return null;
      }

      const dropLat = order.receiver_address.geo_location.lat;
      const dropLng = order.receiver_address.geo_location.lng;

      const apiKey = process.env.GOOGLE_MAPS_API_KEY;
      const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${lat},${lng}&destinations=${dropLat},${dropLng}&mode=driving&departure_time=now&units=metric&key=${apiKey}`;

      const response = await axios.get(url);
      const element = response?.data?.rows?.[0]?.elements?.[0];

      if (element && element.status === 'OK') {
        const durationSeconds = element.duration.value;
        const arrivalTime = new Date(Date.now() + durationSeconds * 1000);
        const formattedTime = this.formatTimeIST(arrivalTime);

        order.arrival_time = formattedTime;
        await order.save();

        return {
          arrival_time: formattedTime,
          eta_minutes: Math.ceil(durationSeconds / 60),
          source: 'google',
        };
      }

      console.warn(
        'Distance Matrix API error:',
        element?.status || 'No element found',
      );
    } catch (error) {
      console.error('Google API error:', error.message);
    }

    // 🟡 Fallback to straight-line ETA if Google fails
    try {
      const order = await this.Order.findById(order_id);
      const dropLat = order.receiver_address.geo_location.lat;
      const dropLng = order.receiver_address.geo_location.lng;

      const distanceKm = this.calculateDistanceInKm(
        Number(lat),
        Number(lng),
        Number(dropLat),
        Number(dropLng),
      );
      const speed = 40; // km/h
      const estimatedMinutes = (distanceKm / speed) * 60;
      const arrivalTime = new Date(Date.now() + estimatedMinutes * 60 * 1000);
      const formattedTime = this.formatTimeIST(arrivalTime);

      order.arrival_time = formattedTime;
      order.eta_minutes = Math.ceil(estimatedMinutes).toString();
      await order.save();

      return {
        arrival_time: formattedTime,
        eta_minutes: Math.ceil(estimatedMinutes),
        source: 'fallback',
      };
    } catch (e) {
      console.error('Fallback ETA calculation error:', e.message);
      return null;
    }
  }

  private calculateDistanceInKm(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const R = 6371; // Earth radius in km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(this.deg2rad(lat1)) *
        Math.cos(this.deg2rad(lat2)) *
        Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  private formatTimeIST(date: Date): string {
    return new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    }).format(date);
  }

  async getWeekWiseEarningInvoice(week: string) {
    try {
      const currentYear = new Date().getFullYear();

      // ✅ Get start and end dates of the week
      const firstDayOfWeek = this.getStartDateOfWeek(+week, currentYear);
      const lastDayOfWeek = this.getEndDateOfWeek(+week, currentYear);

      // ✅ Fetch all completed orders in the week grouped by rider
      const orders = await this.Order.aggregate([
        {
          $match: {
            status: 'completed',
            createdAt: { $gte: firstDayOfWeek, $lte: lastDayOfWeek },
          },
        },
        {
          $group: {
            _id: '$rider_id',
            totalEarnings: { $sum: '$total_amount' },
            totalAdminCommission: {
              $sum: { $ifNull: ['$admin_commission_amount', 0] },
            },
            totalOrders: { $sum: 1 },
            orders: { $push: '$$ROOT' },
          },
        },
      ]);

      // ✅ Fetch wallet earnings/debits for all riders
      const wallets = await this.walletModel.aggregate([
        { $match: { user_type: 'rider' } },
        {
          $project: {
            created_by: 1,
            weeklyCreditEarning: {
              $filter: {
                input: { $ifNull: ['$earning_transaction_history', []] },
                as: 'txn',
                cond: {
                  $and: [
                    { $eq: ['$$txn.type', 'credit-earning'] },
                    { $gte: ['$$txn.created_at', firstDayOfWeek] },
                    { $lte: ['$$txn.created_at', lastDayOfWeek] },
                  ],
                },
              },
            },
            weeklyDebitEarning: {
              $map: {
                input: {
                  $filter: {
                    input: { $ifNull: ['$transaction_history', []] },
                    as: 'txn',
                    cond: {
                      $and: [
                        { $eq: ['$$txn.type', 'debit'] },
                        { $gte: ['$$txn.timestamp', firstDayOfWeek] },
                        { $lte: ['$$txn.timestamp', lastDayOfWeek] },
                      ],
                    },
                  },
                },
                as: 'txn',
                in: {
                  amount: '$$txn.amount',
                  timestamp: '$$txn.timestamp',
                  reason: '$$txn.reason',
                  type: '$$txn.type',
                  admin_commission_amount: {
                    $ifNull: ['$$txn.admin_commission_amount', 0],
                  },
                },
              },
            },
          },
        },
      ]);

      // ✅ Convert wallet array into a Map for quick lookup
      const walletMap = new Map();
      for (const w of wallets) {
        const weeklyCredit = w.weeklyCreditEarning || [];
        const weeklyDebit = w.weeklyDebitEarning || [];

        const totalRiderEarnings = weeklyCredit.reduce(
          (sum, txn) => sum + Number(txn.amount || 0),
          0,
        );

        const totalRiderDebit = weeklyDebit.reduce(
          (sum, txn) => sum + Number(txn.amount || 0),
          0,
        );

        const totalAdminCommission = weeklyDebit.reduce(
          (sum, txn) => sum + Number(txn.admin_commission_amount || 0),
          0,
        );

        walletMap.set(String(w.created_by), {
          weeklyCreditEarning: weeklyCredit,
          weeklyDebitEarning: weeklyDebit,
          totalRiderEarnings,
          totalRiderDebit,
          totalAdminCommission,
        });
      }

      // ✅ Fetch riders once
      const riders = await this.riderModel.find(
        {},
        '_id name email phone profile_pic',
      );

      // ✅ Merge orders and wallet info
      const reports = orders.map((o) => {
        const rider = riders.find((r) => String(r._id) === String(o._id));
        const wallet = walletMap.get(String(o._id)) || {
          weeklyCreditEarning: [],
          weeklyDebitEarning: [],
          totalRiderEarnings: 0,
          totalRiderDebit: 0,
          totalAdminCommission: 0,
        };

        return {
          rider_id: o._id,
          rider_name: rider?.name || 'Unknown',
          week,
          totalOrders: o.totalOrders,
          totalEarnings: o.totalEarnings,
          totalAdminCommission: o.totalAdminCommission || 0, // from orders
          totalRiderEarnings: wallet.totalRiderEarnings,
          totalRiderDebit: wallet.totalRiderDebit,
          totalWalletAdminCommission: wallet.totalAdminCommission, // from wallet transactions
          orders: o.orders,
          weeklyCreditEarning: wallet.weeklyCreditEarning,
          weeklyDebitEarning: wallet.weeklyDebitEarning,
          period: { from: firstDayOfWeek, to: lastDayOfWeek },
        };
      });

      return reports;
    } catch (error) {
      console.error('Error in getWeekWiseEarningInvoice service:', error);
      throw error;
    }
  }

  // ===========================
  // Main function to fetch, generate PDFs & send emails
  // ===========================
  // async SendMailRiderWeekWiseEarningInvoice(
  //   week: string,
  //   rider_ids?: string[],
  // ) {
  //   try {
  //     const currentYear = new Date().getFullYear();
  //     const firstDayOfWeek = this.getStartDateOfWeek(+week, currentYear);
  //     const lastDayOfWeek = this.getEndDateOfWeek(+week, currentYear);

  //     // Fetch orders
  //     const matchCondition: any = {
  //       status: 'completed',
  //       createdAt: { $gte: firstDayOfWeek, $lte: lastDayOfWeek },
  //     };
  //     if (rider_ids?.length) {
  //       matchCondition.rider_id = {
  //         $in: rider_ids.map((id) => new Types.ObjectId(id)),
  //       };
  //     }

  //     const orders = await this.Order.aggregate([
  //       { $match: matchCondition },
  //       {
  //         $group: {
  //           _id: '$rider_id',
  //           totalEarnings: { $sum: '$total_amount' },
  //           totalOrders: { $sum: 1 },
  //           orders: { $push: '$$ROOT' },
  //         },
  //       },
  //     ]);

  //     // Fetch wallets & map them
  //     const wallets = await this.walletModel.aggregate([
  //       { $match: { user_type: 'rider' } },
  //       {
  //         $project: {
  //           created_by: 1,
  //           weeklyCreditEarning: {
  //             $filter: {
  //               input: { $ifNull: ['$earning_transaction_history', []] },
  //               as: 'txn',
  //               cond: {
  //                 $and: [
  //                   { $eq: ['$$txn.type', 'credit-earning'] },
  //                   { $gte: ['$$txn.created_at', firstDayOfWeek] },
  //                   { $lte: ['$$txn.created_at', lastDayOfWeek] },
  //                 ],
  //               },
  //             },
  //           },
  //           weeklyDebitEarning: {
  //             $filter: {
  //               input: { $ifNull: ['$transaction_history', []] },
  //               as: 'txn',
  //               cond: {
  //                 $and: [
  //                   { $eq: ['$$txn.type', 'debit'] },
  //                   { $gte: ['$$txn.timestamp', firstDayOfWeek] },
  //                   { $lte: ['$$txn.timestamp', lastDayOfWeek] },
  //                 ],
  //               },
  //             },
  //           },
  //         },
  //       },
  //     ]);

  //     const walletMap = new Map();
  //     for (const w of wallets) {
  //       const totalRiderEarnings = (w.weeklyCreditEarning || []).reduce(
  //         (sum, txn) => sum + Number(txn.amount || 0),
  //         0,
  //       );
  //       const totalRiderDebit = (w.weeklyDebitEarning || []).reduce(
  //         (sum, txn) => sum + Number(txn.amount || 0),
  //         0,
  //       );

  //       walletMap.set(String(w.created_by), {
  //         weeklyCreditEarning: w.weeklyCreditEarning || [],
  //         weeklyDebitEarning: w.weeklyDebitEarning || [],
  //         totalRiderEarnings,
  //         totalRiderDebit,
  //       });
  //     }

  //     const riders = await this.riderModel.find(
  //       {},
  //       '_id name email phone profile_pic',
  //     );

  //     const reports = [];

  //     for (const o of orders) {
  //       const rider = riders.find((r) => String(r._id) === String(o._id));
  //       const wallet = walletMap.get(String(o._id)) || {
  //         weeklyCreditEarning: [],
  //         weeklyDebitEarning: [],
  //         totalRiderEarnings: 0,
  //         totalRiderDebit: 0,
  //       };

  //       const riderReport = {
  //         rider_id: o._id,
  //         rider_name: rider?.name || 'Unknown',
  //         rider_email: rider?.email || '',
  //         week,
  //         totalEarnings: o.totalEarnings,
  //         totalRiderEarnings: wallet.totalRiderEarnings,
  //         totalRiderDebit: wallet.totalRiderDebit,
  //         totalOrders: o.totalOrders,
  //         orders: o.orders,
  //         weeklyCreditEarning: wallet.weeklyCreditEarning,
  //         weeklyDebitEarning: wallet.weeklyDebitEarning,
  //         period: { from: firstDayOfWeek, to: lastDayOfWeek },
  //       };

  //       // Generate PDF
  //       const pdfBuffer = await this.generateRiderInvoicePDF(riderReport);

  //       // Send email using your existing method
  //       if (rider?.email) {
  //         const subject = `Week ${week} Earnings Invoice`;
  //         const message = `<p>Hello ${rider.name},</p>
  //         <p>Please find attached your earnings invoice for week ${week}.</p>`;

  //         try {
  //           await this.emailService.sendRdierEmailWithAttachment({
  //             to: rider.email,
  //             subject,
  //             body: message,
  //             attachment: pdfBuffer,
  //             filename: `Week-${week}-Invoice.pdf`,
  //             isHtml: true,
  //           });
  //           console.log(`Email sent successfully to ${rider.email}`);
  //         } catch (err) {
  //           console.error(
  //             `Failed to send email to ${rider.email}:`,
  //             err.message || err,
  //           );
  //         }
  //       }

  //       reports.push(riderReport);
  //     }

  //     return reports;
  //   } catch (error) {
  //     console.error('Error in SendMailRiderWeekWiseEarningInvoice:', error);
  //     throw error;
  //   }
  // }
  async SendMailRiderWeekWiseEarningInvoice(
    week: string,
    rider_ids?: string[],
  ) {
    try {
      const currentYear = new Date().getFullYear();
      const firstDayOfWeek = this.getStartDateOfWeek(+week, currentYear);
      const lastDayOfWeek = this.getEndDateOfWeek(+week, currentYear);

      // Fetch orders
      const matchCondition: any = {
        status: 'completed',
        createdAt: { $gte: firstDayOfWeek, $lte: lastDayOfWeek },
      };
      if (rider_ids?.length) {
        matchCondition.rider_id = {
          $in: rider_ids.map((id) => new Types.ObjectId(id)),
        };
      }

      const orders = await this.Order.aggregate([
        { $match: matchCondition },
        {
          $group: {
            _id: '$rider_id',
            totalEarnings: { $sum: '$total_amount' },
            totalAdminCommission: {
              $sum: { $ifNull: ['$admin_commission_amount', 0] },
            },
            totalOrders: { $sum: 1 },
            orders: { $push: '$$ROOT' },
          },
        },
      ]);

      // Fetch wallets & map them
      const wallets = await this.walletModel.aggregate([
        { $match: { user_type: 'rider' } },
        {
          $project: {
            created_by: 1,
            weeklyCreditEarning: {
              $filter: {
                input: { $ifNull: ['$earning_transaction_history', []] },
                as: 'txn',
                cond: {
                  $and: [
                    { $eq: ['$$txn.type', 'credit-earning'] },
                    { $gte: ['$$txn.created_at', firstDayOfWeek] },
                    { $lte: ['$$txn.created_at', lastDayOfWeek] },
                  ],
                },
              },
            },
            weeklyDebitEarning: {
              $map: {
                input: {
                  $filter: {
                    input: { $ifNull: ['$transaction_history', []] },
                    as: 'txn',
                    cond: {
                      $and: [
                        { $eq: ['$$txn.type', 'debit'] },
                        { $gte: ['$$txn.timestamp', firstDayOfWeek] },
                        { $lte: ['$$txn.timestamp', lastDayOfWeek] },
                      ],
                    },
                  },
                },
                as: 'txn',
                in: {
                  amount: '$$txn.amount',
                  timestamp: '$$txn.timestamp',
                  reason: '$$txn.reason',
                  type: '$$txn.type',
                  admin_commission_amount: {
                    $ifNull: ['$$txn.admin_commission_amount', 0],
                  },
                },
              },
            },
          },
        },
      ]);

      const walletMap = new Map();
      for (const w of wallets) {
        const totalRiderEarnings = (w.weeklyCreditEarning || []).reduce(
          (sum, txn) => sum + Number(txn.amount || 0),
          0,
        );
        const totalRiderDebit = (w.weeklyDebitEarning || []).reduce(
          (sum, txn) => sum + Number(txn.amount || 0),
          0,
        );
        const totalAdminCommission = (w.weeklyDebitEarning || []).reduce(
          (sum, txn) => sum + Number(txn.admin_commission_amount || 0),
          0,
        );

        walletMap.set(String(w.created_by), {
          weeklyCreditEarning: w.weeklyCreditEarning || [],
          weeklyDebitEarning: w.weeklyDebitEarning || [],
          totalRiderEarnings,
          totalRiderDebit,
          totalAdminCommission,
        });
      }

      const riders = await this.riderModel.find(
        {},
        '_id name email phone profile_pic',
      );

      const reports = [];

      for (const o of orders) {
        const rider = riders.find((r) => String(r._id) === String(o._id));
        const wallet = walletMap.get(String(o._id)) || {
          weeklyCreditEarning: [],
          weeklyDebitEarning: [],
          totalRiderEarnings: 0,
          totalRiderDebit: 0,
          totalAdminCommission: 0,
        };

        const riderReport = {
          rider_id: o._id,
          rider_name: rider?.name || 'Unknown',
          rider_email: rider?.email || '',
          week,
          totalEarnings: o.totalEarnings,
          totalAdminCommission: o.totalAdminCommission || 0, // from orders
          totalRiderEarnings: wallet.totalRiderEarnings,
          totalRiderDebit: wallet.totalRiderDebit,
          totalWalletAdminCommission: wallet.totalAdminCommission, // from wallet transactions
          totalOrders: o.totalOrders,
          orders: o.orders,
          weeklyCreditEarning: wallet.weeklyCreditEarning,
          weeklyDebitEarning: wallet.weeklyDebitEarning,
          period: { from: firstDayOfWeek, to: lastDayOfWeek },
        };

        // Generate PDF
        const pdfBuffer = await this.generateRiderInvoicePDF(riderReport);

        // Send email
        if (rider?.email) {
          const subject = `Week ${week} Earnings Invoice`;
          const message = `<p>Hello ${rider.name},</p>
        <p>Please find attached your earnings invoice for week ${week}.</p>`;

          try {
            await this.emailService.sendRdierEmailWithAttachment({
              to: rider.email,
              subject,
              body: message,
              attachment: pdfBuffer,
              filename: `Week-${week}-Invoice.pdf`,
              isHtml: true,
            });
            console.log(`Email sent successfully to ${rider.email}`);
          } catch (err) {
            console.error(
              `Failed to send email to ${rider.email}:`,
              err.message || err,
            );
          }
        }

        reports.push(riderReport);
      }

      return reports;
    } catch (error) {
      console.error('Error in SendMailRiderWeekWiseEarningInvoice:', error);
      throw error;
    }
  }

  // ===========================
  // PDF Generation
  // ===========================
  async generateRiderInvoicePDF(riderReport: any): Promise<Buffer> {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const buffers: Buffer[] = [];
    doc.on('data', buffers.push.bind(buffers));

    const logoPath = path.join(
      process.cwd(),
      'public',
      'duuitt',
      'app_icon.png',
    );

    // ---------------------------
    // HEADER
    // ---------------------------
    doc
      .image(logoPath, 40, 20, { width: 60 })
      .fontSize(22)
      .fillColor('#1a1a1a')
      .text('DUUITT', 110, 25)
      .fontSize(14)
      .text(`Rider Weekly Report`, { align: 'right' })
      .fontSize(10)
      .text(`Week ${riderReport.week} Earnings Invoice`, { align: 'right' })
      .text(
        `Period: ${new Date(riderReport.period.from).toLocaleDateString()} - ${new Date(
          riderReport.period.to,
        ).toLocaleDateString()}`,
        { align: 'right' },
      )
      .moveDown(2);

    // ---------------------------
    // RIDER INFO (highlighted box)
    // ---------------------------
    doc
      .rect(40, doc.y, 520, 80) // increased height for extra spacing
      .fill('#f2f2f2')
      .stroke()
      .fillColor('#000')
      .fontSize(12);

    const riderInfoY = doc.y + 10;
    const infoGap = 20; // vertical gap between rows

    // Left column
    doc
      .font('Helvetica-Bold')
      .text(`Rider:`, 50, riderInfoY)
      .font('Helvetica')
      .text(riderReport.rider_name, 120, riderInfoY)

      .font('Helvetica-Bold')
      .text(`Total Earnings:`, 50, riderInfoY + infoGap)
      .font('Helvetica')
      .text(
        riderReport.totalRiderEarnings.toFixed(2),
        150,
        riderInfoY + infoGap,
      )

      .font('Helvetica-Bold')
      .text(`Total Debit:`, 50, riderInfoY + 2 * infoGap)
      .font('Helvetica')
      .text(
        riderReport.totalRiderDebit.toFixed(2),
        150,
        riderInfoY + 2 * infoGap,
      );

    // Right column
    doc
      .font('Helvetica-Bold')
      .text(`Total Orders:`, 300, riderInfoY)
      .font('Helvetica')
      .text(riderReport.totalOrders, 400, riderInfoY)

      .font('Helvetica-Bold')
      .text(`Total Duuitt Commission:`, 300, riderInfoY + infoGap)
      .font('Helvetica')
      .text(
        riderReport.totalWalletAdminCommission.toFixed(2),
        450,
        riderInfoY + infoGap,
      );

    doc.moveDown(5);

    // ---------------------------
    // ORDERS TABLE
    // ---------------------------
    const tableTop = doc.y;
    const col1X = 50;
    const col2X = 100;
    const col3X = 400;

    // Table Header Background
    doc
      .rect(col1X - 10, tableTop - 5, 500, 25)
      .fill('#e6e6e6')
      .stroke();

    doc.fillColor('#000').font('Helvetica-Bold').fontSize(12);
    doc.text('S.No', col1X, tableTop);
    doc.text('Order ID', col2X, tableTop);
    doc.text('Amount', col3X, tableTop);

    let rowY = tableTop + 25;
    doc.font('Helvetica').fontSize(11);

    riderReport.orders.forEach((order, i) => {
      // Draw row border
      doc.rect(col1X - 10, rowY - 5, 500, 20).stroke();

      doc.text(i + 1, col1X, rowY);
      doc.text(order._id.toString(), col2X, rowY, { width: 280 });
      doc.text(order.total_amount.toFixed(2), col3X, rowY, {
        width: 80,
        align: 'right',
      });

      rowY += 20;
    });

    // ---------------------------
    // FOOTER
    // ---------------------------
    const bottom = doc.page.height - 80;
    doc
      .fontSize(10)
      .fillColor('#666')
      .text('Thank you for your service!', 50, bottom, { align: 'center' })
      .text('DUUITT - www.duuitt.com', 50, bottom + 12, { align: 'center' });

    doc.end();

    return new Promise((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(buffers)));
    });
  }

  // ===========================
  // Helpers: start & end of week
  // ===========================

  // Monday (start of ISO week)
  private getStartDateOfWeek(week: number, year: number): Date {
    // ISO week always starts from the 4th of Jan trick
    const simple = new Date(Date.UTC(year, 0, 4));
    const dayOfWeek = simple.getUTCDay() || 7;
    simple.setUTCDate(simple.getUTCDate() + (week - 1) * 7 - (dayOfWeek - 1));
    simple.setUTCHours(0, 0, 0, 0);
    return simple;
  }

  // Sunday (end of ISO week)
  private getEndDateOfWeek(week: number, year: number): Date {
    const start = this.getStartDateOfWeek(week, year);
    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 6);
    end.setUTCHours(23, 59, 59, 999);
    return end;
  }

  // async riderActivityReport(params: {
  //   filterType: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';
  //   date?: string;
  //   startDate?: string;
  //   endDate?: string;
  // }) {
  //   const { filterType, date, startDate, endDate } = params;

  //   let start: Date;
  //   let end: Date;
  //   const inputDate = date ? new Date(date) : null;

  //   // ----- Date Range Setup -----
  //   switch (filterType) {
  //     case 'daily':
  //       if (!inputDate) {
  //         return {
  //           statusCode: 400,
  //           message: 'Date is required for daily filter',
  //           status: 'error',
  //         };
  //       }
  //       start = new Date(inputDate);
  //       start.setHours(0, 0, 0, 0);
  //       end = new Date(inputDate);
  //       end.setHours(23, 59, 59, 999);
  //       break;

  //     case 'weekly':
  //       if (!inputDate) {
  //         return {
  //           statusCode: 400,
  //           message: 'Date is required for weekly filter',
  //           status: 'error',
  //         };
  //       }
  //       const dayOfWeek = inputDate.getDay();
  //       const diffToMonday = (dayOfWeek + 6) % 7;
  //       start = new Date(inputDate);
  //       start.setDate(start.getDate() - diffToMonday);
  //       start.setHours(0, 0, 0, 0);

  //       end = new Date(start);
  //       end.setDate(start.getDate() + 6);
  //       end.setHours(23, 59, 59, 999);
  //       break;

  //     case 'monthly':
  //       if (!inputDate) {
  //         return {
  //           statusCode: 400,
  //           message: 'Date is required for monthly filter',
  //           status: 'error',
  //         };
  //       }
  //       start = new Date(inputDate.getFullYear(), inputDate.getMonth(), 1);
  //       end = new Date(
  //         inputDate.getFullYear(),
  //         inputDate.getMonth() + 1,
  //         0,
  //         23,
  //         59,
  //         59,
  //         999,
  //       );
  //       break;

  //     case 'yearly':
  //       if (!inputDate) {
  //         return {
  //           statusCode: 400,
  //           message: 'Date is required for yearly filter',
  //           status: 'error',
  //         };
  //       }
  //       start = new Date(inputDate.getFullYear(), 0, 1);
  //       end = new Date(inputDate.getFullYear(), 11, 31, 23, 59, 59, 999);
  //       break;

  //     case 'custom':
  //       if (!startDate || !endDate) {
  //         return {
  //           statusCode: 400,
  //           message: 'StartDate and EndDate are required for custom filter',
  //           status: 'error',
  //         };
  //       }
  //       start = new Date(startDate);
  //       start.setHours(0, 0, 0, 0);

  //       end = new Date(endDate);
  //       end.setHours(23, 59, 59, 999);
  //       break;

  //     default:
  //       return {
  //         statusCode: 400,
  //         message: 'Invalid filter type',
  //         status: 'error',
  //       };
  //   }

  //   // ----- Fetch Completed Orders in Range -----
  //   const orders = await this.Order.find({
  //     status: 'completed',
  //     createdAt: { $gte: start, $lte: end },
  //   });

  //   // ----- Fetch Wallet Transactions in Range -----
  //   const wallets = await this.walletModel.aggregate([
  //     { $match: { user_type: 'rider' } },
  //     {
  //       $project: {
  //         created_by: 1,
  //         creditEarning: {
  //           $filter: {
  //             input: { $ifNull: ['$earning_transaction_history', []] },
  //             as: 'txn',
  //             cond: {
  //               $and: [
  //                 { $eq: ['$$txn.type', 'credit-earning'] },
  //                 { $gte: ['$$txn.created_at', start] },
  //                 { $lte: ['$$txn.created_at', end] },
  //               ],
  //             },
  //           },
  //         },
  //         debitEarning: {
  //           $filter: {
  //             input: { $ifNull: ['$transaction_history', []] },
  //             as: 'txn',
  //             cond: {
  //               $and: [
  //                 { $eq: ['$$txn.type', 'debit'] },
  //                 { $gte: ['$$txn.timestamp', start] },
  //                 { $lte: ['$$txn.timestamp', end] },
  //               ],
  //             },
  //           },
  //         },
  //       },
  //     },
  //   ]);

  //   // ----- Build Wallet Map -----
  //   const walletMap = new Map();
  //   for (const w of wallets) {
  //     const totalRiderEarnings = (w.creditEarning || []).reduce(
  //       (sum, txn) => sum + Number(txn.amount || 0),
  //       0,
  //     );
  //     const totalRiderDebit = (w.debitEarning || []).reduce(
  //       (sum, txn) => sum + Number(txn.amount || 0),
  //       0,
  //     );

  //     walletMap.set(String(w.created_by), {
  //       totalRiderEarnings,
  //       totalRiderDebit,
  //       creditEarning: w.creditEarning || [],
  //       debitEarning: w.debitEarning || [],
  //     });
  //   }

  //   // ----- Get Rider Info -----
  //   const riders = await this.riderModel.find(
  //     {},
  //     '_id name email phone profile_pic',
  //   );

  //   // ----- Combine Orders + Wallets Per Rider -----
  //   let riderReports = riders.map((r) => {
  //     const riderOrders = orders.filter(
  //       (o) => String(o.rider_id) === String(r._id),
  //     );
  //     const wallet = walletMap.get(String(r._id)) || {
  //       totalRiderEarnings: 0,
  //       totalRiderDebit: 0,
  //       creditEarning: [],
  //       debitEarning: [],
  //     };

  //     return {
  //       rider: r,
  //       totalOrders: riderOrders.length,
  //       totalEarnings: riderOrders.reduce(
  //         (sum, o) => sum + Number(o.total_amount || 0),
  //         0,
  //       ),
  //       orders: riderOrders,
  //       wallet,
  //     };
  //   });

  //   // 🚨 Filter out riders with no data (no orders + no wallet txns)
  //   riderReports = riderReports.filter(
  //     (r) =>
  //       r.totalOrders > 0 ||
  //       r.wallet.totalRiderEarnings > 0 ||
  //       r.wallet.totalRiderDebit > 0,
  //   );

  //   // If nothing left after filtering → return no data
  //   if (riderReports.length === 0) {
  //     return {
  //       statusCode: 404,
  //       status: 'error',
  //       message: 'No data found for the selected period',
  //     };
  //   }

  //   return {
  //     statusCode: 200,
  //     status: 'success',
  //     data: {
  //       dateRange: { start, end },
  //       riderReports,
  //     },
  //   };
  // }
  async riderActivityReport(params: {
    filterType: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';
    date?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const { filterType, date, startDate, endDate } = params;

    let start: Date;
    let end: Date;
    const inputDate = date ? new Date(date) : null;

    // ----- Date Range Setup -----
    switch (filterType) {
      case 'daily':
        if (!inputDate) {
          return {
            statusCode: 400,
            message: 'Date is required for daily filter',
            status: 'error',
          };
        }
        start = new Date(inputDate);
        start.setHours(0, 0, 0, 0);
        end = new Date(inputDate);
        end.setHours(23, 59, 59, 999);
        break;

      case 'weekly':
        if (!inputDate) {
          return {
            statusCode: 400,
            message: 'Date is required for weekly filter',
            status: 'error',
          };
        }
        const dayOfWeek = inputDate.getDay();
        const diffToMonday = (dayOfWeek + 6) % 7;
        start = new Date(inputDate);
        start.setDate(start.getDate() - diffToMonday);
        start.setHours(0, 0, 0, 0);
        end = new Date(start);
        end.setDate(start.getDate() + 6);
        end.setHours(23, 59, 59, 999);
        break;

      case 'monthly':
        if (!inputDate) {
          return {
            statusCode: 400,
            message: 'Date is required for monthly filter',
            status: 'error',
          };
        }
        start = new Date(inputDate.getFullYear(), inputDate.getMonth(), 1);
        end = new Date(
          inputDate.getFullYear(),
          inputDate.getMonth() + 1,
          0,
          23,
          59,
          59,
          999,
        );
        break;

      case 'yearly':
        if (!inputDate) {
          return {
            statusCode: 400,
            message: 'Date is required for yearly filter',
            status: 'error',
          };
        }
        start = new Date(inputDate.getFullYear(), 0, 1);
        end = new Date(inputDate.getFullYear(), 11, 31, 23, 59, 59, 999);
        break;

      case 'custom':
        if (!startDate || !endDate) {
          return {
            statusCode: 400,
            message: 'StartDate and EndDate are required for custom filter',
            status: 'error',
          };
        }
        start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        break;

      default:
        return {
          statusCode: 400,
          message: 'Invalid filter type',
          status: 'error',
        };
    }

    // ----- Fetch Completed Orders in Range -----
    const orders = await this.Order.find({
      status: 'completed',
      createdAt: { $gte: start, $lte: end },
    });

    // ----- Fetch Wallet Transactions in Range (including admin_commission_amount) -----
    const wallets = await this.walletModel.aggregate([
      { $match: { user_type: 'rider' } },
      {
        $project: {
          created_by: 1,
          creditEarning: {
            $filter: {
              input: { $ifNull: ['$earning_transaction_history', []] },
              as: 'txn',
              cond: {
                $and: [
                  { $eq: ['$$txn.type', 'credit-earning'] },
                  { $gte: ['$$txn.created_at', start] },
                  { $lte: ['$$txn.created_at', end] },
                ],
              },
            },
          },
          debitEarning: {
            $map: {
              input: {
                $filter: {
                  input: { $ifNull: ['$transaction_history', []] },
                  as: 'txn',
                  cond: {
                    $and: [
                      { $eq: ['$$txn.type', 'debit'] },
                      { $gte: ['$$txn.timestamp', start] },
                      { $lte: ['$$txn.timestamp', end] },
                    ],
                  },
                },
              },
              as: 'txn',
              in: {
                amount: '$$txn.amount',
                timestamp: '$$txn.timestamp',
                reason: '$$txn.reason',
                type: '$$txn.type',
                admin_commission_amount: {
                  $ifNull: ['$$txn.admin_commission_amount', 0],
                },
              },
            },
          },
        },
      },
    ]);

    // ----- Build Wallet Map -----
    const walletMap = new Map();
    for (const w of wallets) {
      const totalRiderEarnings = (w.creditEarning || []).reduce(
        (sum, txn) => sum + Number(txn.amount || 0),
        0,
      );
      const totalRiderDebit = (w.debitEarning || []).reduce(
        (sum, txn) => sum + Number(txn.amount || 0),
        0,
      );
      const totalAdminCommission = (w.debitEarning || []).reduce(
        (sum, txn) => sum + Number(txn.admin_commission_amount || 0),
        0,
      );

      walletMap.set(String(w.created_by), {
        totalRiderEarnings,
        totalRiderDebit,
        totalAdminCommission,
        creditEarning: w.creditEarning || [],
        debitEarning: w.debitEarning || [],
      });
    }

    // ----- Get Rider Info -----
    const riders = await this.riderModel.find(
      {},
      '_id name email phone profile_pic',
    );

    // ----- Combine Orders + Wallets Per Rider -----
    let riderReports = riders.map((r) => {
      const riderOrders = orders.filter(
        (o) => String(o.rider_id) === String(r._id),
      );
      const wallet = walletMap.get(String(r._id)) || {
        totalRiderEarnings: 0,
        totalRiderDebit: 0,
        totalAdminCommission: 0,
        creditEarning: [],
        debitEarning: [],
      };

      return {
        rider: r,
        totalOrders: riderOrders.length,
        totalEarnings: riderOrders.reduce(
          (sum, o) => sum + Number(o.total_amount || 0),
          0,
        ),
        totalAdminCommission: wallet.totalAdminCommission,
        orders: riderOrders,
        wallet,
      };
    });

    // 🚨 Filter out riders with no data
    riderReports = riderReports.filter(
      (r) =>
        r.totalOrders > 0 ||
        r.wallet.totalRiderEarnings > 0 ||
        r.wallet.totalRiderDebit > 0,
    );

    if (riderReports.length === 0) {
      return {
        statusCode: 404,
        status: 'error',
        message: 'No data found for the selected period',
      };
    }

    return {
      statusCode: 200,
      status: 'success',
      data: {
        dateRange: { start, end },
        riderReports,
      },
    };
  }

  async generateInvoice(orderId: string, res: Response) {
    // Step 1: Find food order only
    const foodOrder = await this.foodOrderModel.findById(orderId).lean();
    if (!foodOrder) {
      return {
        status: 404,
        message: 'Food order not found',
      };
    }

    // Step 2: Setup PDF
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename=invoice_${orderId}.pdf`,
    );
    doc.pipe(res);

    // -------- HEADER --------
    doc
      .fontSize(22)
      .font('Helvetica-Bold')
      .text('DUUIT', { align: 'center' })
      .fontSize(14)
      .font('Helvetica')
      .text('INVOICE', { align: 'center' });
    doc.moveDown(1);

    const drawLine = (y: number) => {
      doc
        .strokeColor('#aaaaaa')
        .lineWidth(1)
        .moveTo(50, y)
        .lineTo(550, y)
        .stroke();
    };

    drawLine(doc.y);

    // ---------------- ORDER INFO ----------------
    doc
      .moveDown(0.5)
      .fontSize(12)
      .text(`Invoice No: ${foodOrder?.invoice_no || 'N/A'}`, {
        continued: true,
      })
      .text(`   Order ID: ${foodOrder.order_id}`)
      .text(`Date: ${new Date(foodOrder.createdAt).toLocaleString()}`)
      .text(`Order Type: Food`);
    doc.moveDown(0.5);
    drawLine(doc.y);

    // ---------------- CUSTOMER & RESTAURANT ----------------
    const customer = await this.customerModel.findById(foodOrder.customer_id);
    const restaurant = await this.restaurantModel.findById(
      foodOrder.restaurant_id,
    );
    const rider = await this.riderModel
      .findById(foodOrder.rider_id)
      .select('_id name email phone');

    const leftX = 50;
    const rightX = 300;
    const yStart = doc.y;

    // Customer
    doc
      .font('Helvetica-Bold')
      .text('Customer', leftX, yStart, { underline: true });
    doc
      .font('Helvetica')
      .text(`Name: ${customer?.name || 'N/A'}`, leftX)
      .text(`Phone: ${customer?.phone || 'N/A'}`, leftX)
      .text(`Email: ${customer?.email || 'N/A'}`, leftX);

    // Restaurant
    doc
      .font('Helvetica-Bold')
      .text('Restaurant', rightX, yStart, { underline: true });
    doc
      .font('Helvetica')
      .text(`Name: ${restaurant?.name || 'N/A'}`, rightX)
      // .text(`Phone: ${restaurant?.phone || 'N/A'}`, rightX)
      .text(`Address: ${restaurant?.address || 'N/A'}`, rightX)
      .text(`Delivery partner's Name: ${rider?.name || 'N/A'}`, rightX);

    // Adjust Y for delivery address
    doc.y += 60;
    doc
      .font('Helvetica-Bold')
      .text('Delivery Address', leftX, doc.y, { underline: true });
    doc
      .font('Helvetica')
      .text(foodOrder.delivery_address?.name || '', leftX)
      .text(foodOrder.delivery_address?.phone || '', leftX)
      .text(foodOrder.delivery_address?.address || '', leftX);

    doc.moveDown(0.5);

    // ---------------- ORDER ITEMS ----------------
    if (
      Array.isArray(foodOrder.cart_items) &&
      foodOrder.cart_items.length > 0
    ) {
      doc
        .font('Helvetica-Bold')
        .fontSize(14)
        .text('Order Items', { underline: true });
      doc.moveDown(0.5);

      const tableTop = doc.y;
      const itemX = 100;
      const qtyX = 300;
      const priceX = 370;
      const totalX = 450;
      const rowHeight = 20;

      // Header background
      doc
        .rect(50, tableTop - 2, 500, rowHeight)
        .fill('#f0f0f0')
        .stroke();
      doc.fillColor('black').font('Helvetica-Bold').fontSize(12);

      doc.text('S.No', 50, tableTop, { width: 50, align: 'left' });
      doc.text('Item', itemX, tableTop, { width: 200, align: 'left' });
      doc.text('Qty', qtyX, tableTop, { width: 50, align: 'center' });
      doc.text('Price', priceX, tableTop, { width: 70, align: 'right' });
      doc.text('Total', totalX, tableTop, { width: 100, align: 'right' });

      drawLine(tableTop + rowHeight - 2);

      // Items
      doc.font('Helvetica').fontSize(12);
      foodOrder.cart_items.forEach((item: any, i: number) => {
        const y = tableTop + rowHeight + i * rowHeight;
        const itemTotal = (item.food_item_price || 0) * (item.quantity || 0);

        if (i % 2 === 0) {
          doc
            .rect(50, y - 2, 500, rowHeight)
            .fill('#fafafa')
            .stroke();
          doc.fillColor('black');
        }

        doc.text(`${i + 1}`, 50, y, { width: 50, align: 'left' });
        doc.text(`${item.varient_name || 'Item'}`, itemX, y, {
          width: 200,
          align: 'left',
        });
        doc.text(`${item.quantity}`, qtyX, y, { width: 50, align: 'center' });
        doc.text(`${item.food_item_price}`, priceX, y, {
          width: 70,
          align: 'right',
        });
        doc.text(`${itemTotal.toFixed(2)}`, totalX, y, {
          width: 100,
          align: 'right',
        });
      });

      doc.moveDown(1);
    }

    // ---------------- BILLING ----------------
    doc.moveDown(1.5);
    doc
      .font('Helvetica-Bold')
      .fontSize(14)
      .text('Billing Summary', { align: 'center', underline: true });
    doc.moveDown(0.5);

    doc.font('Helvetica').fontSize(12);
    const billingLeftX = 50;
    const billingRightX = 450;
    let currentY = doc.y;

    const printBillingLine = (
      label: string,
      value: number | string,
      y: number,
    ) => {
      doc.text(label, billingLeftX, y);
      doc.text(`${value}`, billingRightX, y, { align: 'right' });
    };

    currentY += 15;
    printBillingLine(
      'Subtotal:',
      foodOrder.item_sub_total_amount || 0,
      currentY,
    );
    currentY += 15;
    printBillingLine('Discount:', `-${foodOrder.coupon_amount || 0}`, currentY);
    currentY += 15;
    printBillingLine('Delivery Fee:', foodOrder.delivery_fee || 0, currentY);
    currentY += 15;
    printBillingLine('Packing Fee:', foodOrder.packing_fee || 0, currentY);
    currentY += 15;
    printBillingLine('Tax:', foodOrder.tax_amount || 0, currentY);
    currentY += 15;
    printBillingLine(
      'Restaurant Charges:',
      foodOrder.restaurant_charge_amount || 0,
      currentY,
    );

    currentY += 20;
    doc.font('Helvetica-Bold').text('Total:', billingLeftX, currentY);
    doc
      .font('Helvetica-Bold')
      .text(`${foodOrder.total_amount || 0}`, billingRightX, currentY, {
        align: 'right',
      });

    // ---------------- PAYMENT ----------------
    doc.moveDown(2);
    doc
      .font('Helvetica-Bold')
      .fontSize(14)
      .text('Payment Info', { align: 'center', underline: true });
    doc.moveDown(0.5);

    doc.font('Helvetica').fontSize(12);
    const paymentYStart = doc.y;
    const labelX = 50;
    const valueX = 450;

    doc.text('Mode:', labelX, paymentYStart);
    doc.text(`${foodOrder.payment_method_id || 'N/A'}`, valueX, paymentYStart, {
      align: 'right',
    });

    doc.text('Status:', labelX, paymentYStart + 15);
    doc.text(
      `${foodOrder.payment_status || 'N/A'}`,
      valueX,
      paymentYStart + 15,
      { align: 'right' },
    );

    doc.text('Transaction ID:', labelX, paymentYStart + 30);
    doc.text(
      `${foodOrder.transaction_id || 'N/A'}`,
      valueX,
      paymentYStart + 30,
      { align: 'right' },
    );

    // ---------------- FOOTER ----------------
    // ---------------- FOOTER ----------------
    doc.moveDown(2);
    drawLine(doc.y);
    doc
      .fontSize(10)
      .text('Thank you for your order!', 50, doc.y + 5, { align: 'center' });

    // ---------------- TERMS & CONDITIONS ----------------
    doc.moveDown(2);
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('Terms & Conditions:', { underline: true });

    doc.moveDown(0.5);
    doc
      .font('Helvetica')
      .fontSize(9)
      .list([
        'This is only a summary of the order placed by you on DUUIT platform, and not a tax invoice. The tax invoice towards the items ordered by you shall be sent to you directly by the restaurant.',
        'The delivery charge and delivery surge are collected by DUUIT on behalf of the person or entity undertaking delivery of this order.',
        'If you have any issues or queries in respect of your order, please contact the customer chat support through DUUIT platform.',
        "In case you need to get more information about restaurant's FSSAI status, please visit https://foscos.fssai.gov.in/ and use the FBO search option with the FSSAI License / Registration number.",
        'Please note that we do not have a customer care phone number and we never ask for any bank account details such as CVV, account number, UPI Pin etc. across our other support channels. For your safety please do not share these details with anyone over any medium.',
      ]);

    doc.end();
  }

  async generateParcelInvoice(orderId: string, res: Response) {
    try {
      const order = await this.Order.findById(orderId).lean();
      if (!order) throw new Error('Order not found');

      const doc = new PDFDocument({ margin: 50, size: 'A4' });

      const riderDetails = await this.riderModel
        .findById(order.rider_id)
        .select('name profile_pic vehicle_info')
        .lean();

      const customerDetails = await this.customerModel
        .findById(order.customer_id)
        .select('name phone')
        .lean();

      const logoPath = path.join(
        __dirname,
        '..',
        '..',
        'public',
        'duuitt',
        'app_icon.png',
      );

      // Page dimensions
      const pageWidth = doc.page.width;
      const pageHeight = doc.page.height;
      const leftMargin = 50;
      const rightMargin = pageWidth - 50;
      const contentWidth = rightMargin - leftMargin;

      // ---------- Header Section ----------
      let currentY = 30;

      // Logo positioning (top-left)
      if (fs.existsSync(logoPath)) {
        doc.image(logoPath, leftMargin, currentY, { width: 80, height: 80 });
      }

      // Company info (top-right)
      doc
        .fontSize(16)
        .font('Helvetica-Bold')
        .text('DUUITT DELIVERY', leftMargin + 120, currentY + 10);

      doc
        .fontSize(10)
        .font('Helvetica')
        .text(
          'Fast & Reliable Delivery Service',
          leftMargin + 120,
          currentY + 35,
        )
        .text('support@duuitt.com', leftMargin + 120, currentY + 50)
        .text('www.duuitt.com', leftMargin + 120, currentY + 65);

      currentY += 100;

      // ---------- Invoice Title ----------
      doc
        .fontSize(20)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text('TAX INVOICE', { align: 'center' });

      currentY += 40;

      // ---------- Invoice Info Section (2 columns) ----------
      // Left column - Invoice details
      const leftColX = leftMargin;
      const rightColX = leftMargin + contentWidth / 2 + 20;

      doc
        .fillColor('#000')
        .fontSize(12)
        .font('Helvetica-Bold')
        .text('INVOICE DETAILS', leftColX, currentY);

      doc
        .fontSize(10)
        .font('Helvetica')
        .text(
          `Invoice No: ${order.order_id || order._id}`,
          leftColX,
          currentY + 20,
        )
        .text(
          `Date: ${new Date(order.createdAt).toLocaleDateString()}`,
          leftColX,
          currentY + 35,
        )
        .text(
          `Tracking ID: ${order.tracking_id || 'N/A'}`,
          leftColX,
          currentY + 50,
        );

      // Right column - Customer details
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .text('CUSTOMER DETAILS', rightColX, currentY);

      doc
        .fontSize(10)
        .font('Helvetica')
        .text(
          `Name: ${customerDetails?.name || 'N/A'}`,
          rightColX,
          currentY + 20,
        )
        .text(
          `Phone: ${customerDetails?.phone || 'N/A'}`,
          rightColX,
          currentY + 35,
        )
        .text(`Customer ID: ${order.customer_id}`, rightColX, currentY + 50);

      currentY += 80;

      // ---------- Addresses Section ----------
      // Get addresses
      const pickupAddress = await this.getAddress(
        Number(order.sender_address?.geo_location?.lat),
        Number(order.sender_address?.geo_location?.lng),
        (order.sender_address as any)?.location_id,
      );
      const dropAddress = await this.getAddress(
        Number(order.receiver_address?.geo_location?.lat),
        Number(order.receiver_address?.geo_location?.lng),
        (order.receiver_address as any)?.location_id,
      );

      // Draw border for addresses section
      doc.rect(leftMargin, currentY - 5, contentWidth, 80).stroke('#ddd');

      // Pickup address (left)
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text('PICKUP LOCATION', leftColX + 5, currentY + 5);

      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#000')
        .text(
          pickupAddress || 'Pickup address not available',
          leftColX + 5,
          currentY + 22,
          {
            width: contentWidth / 2 - 15,
            height: 45,
          },
        );

      // Drop address (right)
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text('DROP LOCATION', rightColX + 5, currentY + 5);

      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#000')
        .text(
          dropAddress || 'Drop address not available',
          rightColX + 5,
          currentY + 22,
          {
            width: contentWidth / 2 - 15,
            height: 45,
          },
        );

      currentY += 90;

      // ---------- Rider Details Section ----------
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text('DELIVERY PARTNER', leftMargin, currentY);

      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor('#000')
        .text(
          `Rider: ${riderDetails?.name || 'N/A'}`,
          leftMargin,
          currentY + 20,
        )
        .text(
          `Vehicle: ${riderDetails?.vehicle_info?.vehicle_type || 'N/A'}`,
          leftMargin,
          currentY + 35,
        );

      currentY += 65;

      // ---------- Bill Details Table ----------
      doc
        .fontSize(14)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text('BILLING DETAILS', leftMargin, currentY);

      currentY += 25;

      // Table header
      const tableTop = currentY;
      const itemCol = leftMargin;
      const amountCol = rightMargin - 80;

      doc
        .rect(leftMargin, tableTop, contentWidth, 25)
        .fill('#f8f9fa')
        .stroke('#ddd');

      doc
        .fillColor('#000')
        .fontSize(11)
        .font('Helvetica-Bold')
        .text('Description', itemCol + 10, tableTop + 8)
        .text('Amount', amountCol - 20, tableTop + 8);

      currentY = tableTop + 30;

      // Table rows
      const billingItems = [
        ['Delivery Fee', order.billing_detail.delivery_fee],
        ['Distance Fee', order.billing_detail.distance_fee],
        ['Platform Fee', order.billing_detail.platform_fee],
        ['Discount', -order.billing_detail.discount],
        ['GST', order.billing_detail.gst_fee.toFixed(2)],
      ];

      billingItems.forEach(([description, amount], index) => {
        const rowY = currentY + index * 25;

        // Alternate row colors
        if (index % 2 === 0) {
          doc
            .rect(leftMargin, rowY, contentWidth, 25)
            .fill('#fafafa')
            .stroke('#ddd');
        } else {
          doc.rect(leftMargin, rowY, contentWidth, 25).stroke('#ddd');
        }

        // Convert amount to number for comparison
        const numericAmount =
          typeof amount === 'string' ? parseFloat(amount) : amount;
        const displayAmount =
          numericAmount >= 0
            ? `${numericAmount}`
            : `(${Math.abs(numericAmount)})`;

        doc
          .fillColor('#000')
          .fontSize(10)
          .font('Helvetica')
          .text(description, itemCol + 10, rowY + 8)
          .text(displayAmount, amountCol - 20, rowY + 8);
      });

      currentY += billingItems.length * 25 + 10;

      // Total row
      doc
        .rect(leftMargin, currentY, contentWidth, 30)
        .fill('#2c5aa0')
        .stroke('#2c5aa0');

      doc
        .fillColor('#fff')
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('TOTAL AMOUNT', itemCol + 10, currentY + 8)
        .text(`${order.total_amount}`, amountCol - 20, currentY + 8);

      currentY += 50;

      // ---------- Payment Info ----------
      doc
        .fillColor('#000')
        .fontSize(12)
        .font('Helvetica-Bold')
        .text('PAYMENT INFORMATION', leftMargin, currentY);

      doc
        .fontSize(10)
        .font('Helvetica')
        .text(
          `Payment Method: ${order.payment_mode?.toUpperCase() || 'N/A'}`,
          leftMargin,
          currentY + 20,
        )
        .text(`Amount Paid: ${order.total_amount}`, leftMargin, currentY + 35)
        .text(
          `Payment Status: ${order.status?.toUpperCase() || 'N/A'}`,
          leftMargin,
          currentY + 50,
        );

      currentY += 80;

      // ---------- Thank You Message ----------
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text(
          `Thank you for choosing Duuitt, ${customerDetails?.name || 'Customer'}!`,
          {
            align: 'center',
          },
        );

      // ---------- Footer ----------
      const footerY = pageHeight - 80;
      doc
        .fontSize(8)
        .font('Helvetica')
        .fillColor('#666')
        .text(
          'This is a computer generated invoice and does not require a physical signature.',
          {
            align: 'center',
            y: footerY,
          },
        )
        .text('For any queries, please contact us at support@duuitt.com', {
          align: 'center',
          y: footerY + 15,
        });

      // ---------- Error Handling ----------
      doc.on('error', (err) => {
        console.error('PDFKit error:', err.message);
        if (!res.headersSent) {
          res.status(500).json({
            statusCode: 500,
            message: 'Failed to generate invoice',
            status: 'failure',
            data: null,
          });
        }
      });

      // ---------- Stream PDF ----------
      res.setHeader(
        'Content-Disposition',
        `inline; filename=parcel-invoice-${orderId}.pdf`,
      );
      res.setHeader('Content-Type', 'application/pdf');

      doc.pipe(res);
      doc.end();
    } catch (error) {
      console.error('Generate invoice failed:', error);
      if (!res.headersSent) {
        res.status(500).json({
          statusCode: 500,
          message: error.message || 'Something went wrong',
          status: 'failure',
          data: null,
        });
      }
    }
  }

  private async getAddress(
    lat: number,
    lng: number,
    placeId?: string,
  ): Promise<string> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    try {
      if (placeId) {
        const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&key=${apiKey}`;
        const res = await axios.get(url);
        if (res.data.status === 'OK') {
          return res.data.result.formatted_address;
        }
      } else {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`;
        const res = await axios.get(url);
        if (res.data.status === 'OK' && res.data.results.length > 0) {
          return res.data.results[0].formatted_address;
        }
      }
    } catch (e) {
      console.error('Address lookup failed:', e.message);
    }
    return 'Address not available';
  }
  async generateOrderSummary(orderId: string, res: Response) {
    const order = await this.foodOrderModel
      .findById(orderId)
      .populate('customer_id')
      .populate('restaurant_id')
      .lean();

    if (!order) {
      return res.json({
        message: 'Order not found',
        data: null,
        statusCode: 404,
        success: false,
      });
    }

    // ---------------- FETCH RELATED DATA ----------------
    const restaurant = await this.restaurantModel.findById(order.restaurant_id);
    const rider = await this.riderModel
      .findById(order.rider_id)
      .select('_id name email phone');

    // collect all food_item_ids from cart_items
    const allFoodItemIds = new Set<string>();
    (order.cart_items || []).forEach((ci: any) => {
      if (ci.food_item_id) {
        allFoodItemIds.add(ci.food_item_id.toString());
      }
    });

    // fetch food items
    const foodItems = await this.dishItemModel
      .find({ _id: { $in: Array.from(allFoodItemIds) } })
      .select('_id name image veg_nonveg selling_price')
      .lean();

    // map for quick access
    const foodItemMap = new Map<string, any>();
    foodItems.forEach((item) => {
      foodItemMap.set(item._id.toString(), item);
    });

    // enrich cart_items with food_item details
    const enrichedCartItems = (order.cart_items || []).map((ci: any) => {
      const foodItem = foodItemMap.get(ci.food_item_id?.toString()) || {};
      return {
        ...ci,
        food_item_name: foodItem.name || null,
        food_item_image: foodItem.image || null,
        veg_nonveg: foodItem.veg_nonveg || null,
        selling_price: foodItem.selling_price || null,
      };
    });

    // ---------------- PDF GENERATION ----------------
    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename=order_summary_${orderId}.pdf`,
    );

    doc.pipe(res);

    // ---------- HEADER ----------
    doc.fontSize(20).font('Helvetica-Bold').text('Order Summary & Receipt', {
      align: 'center',
    });
    doc.moveDown(1);

    doc.rect(40, 40, doc.page.width - 80, doc.page.height - 80).stroke(); // border box

    // ---------- ORDER INFO ----------
    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .text(`Order ID:`, 60, doc.y, { continued: true })
      .font('Helvetica')
      .text(` ${order.order_id}`);
    doc.text(`Invoice No: ${order.invoice_no}`, 60);
    doc.text(`Order Date: ${new Date(order.createdAt).toLocaleString()}`, 60);
    doc.moveDown(0.5);

    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke(); // separator line
    doc.moveDown(0.5);

    // ---------- CUSTOMER INFO ----------
    doc.font('Helvetica-Bold').text('Customer Details', 60);
    doc.font('Helvetica').text(`Name: ${order.delivery_address?.name}`, 70);
    doc.text(`Address: ${order.delivery_address?.address}`, 70);
    doc.moveDown(0.5);

    // ---------- RESTAURANT INFO ----------
    doc.font('Helvetica-Bold').text('Restaurant Details', 60);
    doc.font('Helvetica').text(`Name: ${restaurant.name}`, 70);
    doc.text(`Address: ${restaurant.address}`, 70);
    doc.moveDown(0.5);

    // ---------- RIDER INFO ----------
    doc.font('Helvetica-Bold').text('Delivery Partner', 60);
    doc.font('Helvetica').text(`${rider?.name || 'N/A'}`, 70);
    doc.moveDown(1);

    // ---------- CART TABLE HEADER ----------
    const rowHeight = 20;
    doc.font('Helvetica-Bold');
    doc.rect(50, doc.y, 500, rowHeight).fill('#f2f2f2').stroke(); // grey background
    doc.fillColor('black');

    let headerY = doc.y;
    doc.text('Item', 55, headerY + 5);
    doc.text('Qty', 250, headerY + 5, { width: 50, align: 'right' });
    doc.text('Unit Price', 320, headerY + 5, { width: 70, align: 'right' });
    doc.text('Total', 420, headerY + 5, { width: 100, align: 'right' });

    doc.y = headerY + rowHeight;

    // ---------- CART ITEMS ----------
    let isAlt = false;

    enrichedCartItems.forEach((item: any) => {
      const totalPrice = item.varient_price * item.quantity;
      const rowY = doc.y;

      if (isAlt) {
        doc.rect(50, rowY, 500, rowHeight).fill('#fafafa').stroke();
        doc.fillColor('black');
      }

      let displayName = item.food_item_name || '';

      if (
        item.varient_name &&
        item.varient_name.toLowerCase().trim() !==
          displayName.toLowerCase().trim()
      ) {
        displayName += ` - ${item.varient_name}`;
      }
      doc.font('Helvetica').text(displayName, 55, rowY + 5);
      doc.text(String(item.quantity), 250, rowY + 5, {
        width: 50,
        align: 'right',
      });
      doc.text(`${item.varient_price}`, 320, rowY + 5, {
        width: 70,
        align: 'right',
      });
      doc.text(`${totalPrice}`, 420, rowY + 5, { width: 100, align: 'right' });

      doc.y = rowY + rowHeight;
      isAlt = !isAlt;
    });

    doc.moveDown(1);
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(0.5);

    // ---------- CHARGES ----------
    const charges = [
      { label: 'Subtotal', value: order.item_sub_total_amount },
      { label: 'Taxes', value: order.tax_amount },
      { label: 'Packing Fee', value: order.packing_fee },
      { label: 'Delivery Fee', value: order.delivery_fee },
      { label: 'Platform Fee', value: order.packing_fee || 0 },
      { label: 'Coupon Discount', value: -order.coupon_amount },
      { label: 'Restaurant Charges', value: order.restaurant_charge_amount },
    ];

    charges.forEach((c) => {
      const rowY = doc.y;
      doc.font('Helvetica').text(c.label, 320, rowY, { width: 120 });
      doc.text(c.value.toFixed(2), 440, rowY, { width: 100, align: 'right' });
      doc.y = rowY + 15;
    });

    // ---------- TOTAL ----------
    const totalY = doc.y;
    doc
      .rect(310, totalY - 2, 250, 22)
      .fillColor('#f0f0f0')
      .fill();
    doc.fillColor('black');

    doc.fontSize(14).font('Helvetica-Bold');
    doc.text('Total:', 320, totalY, { width: 120 });
    doc.text(`${order.total_amount.toFixed(2)}`, 440, totalY, {
      width: 100,
      align: 'right',
    });

    doc.y = totalY + 25;

    // ---------- FOOTER ----------
    doc.moveDown(2);
    doc
      .fontSize(10)
      .font('Helvetica')
      .text('Thank you for your order!', 50, doc.y + 5, { align: 'center' });

    // ---------- TERMS & CONDITIONS ----------
    doc.moveDown(2);
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('Terms & Conditions:', { underline: true });

    doc.moveDown(0.5);
    doc
      .font('Helvetica')
      .fontSize(9)
      .list([
        'This is only a summary of the order placed by you on DUUIT platform, and not a tax invoice. The tax invoice towards the items ordered by you shall be sent to you directly by the restaurant.',
        'The delivery charge and delivery surge are collected by DUUIT on behalf of the person or entity undertaking delivery of this order.',
        'If you have any issues or queries in respect of your order, please contact the customer chat support through DUUIT platform.',
        "In case you need to get more information about restaurant's FSSAI status, please visit https://foscos.fssai.gov.in/ and use the FBO search option with the FSSAI License / Registration number.",
        'Please note that we do not have a customer care phone number and we never ask for any bank account details such as CVV, account number, UPI Pin etc. across our other support channels. For your safety please do not share these details with anyone over any medium.',
      ]);

    doc.end();
  }

  async generateParcelOrderSummary(orderId: string, res: Response) {
    try {
      const order = await this.Order.findById(orderId).lean();
      if (!order) throw new Error('Order not found');

      const riderDetails = await this.riderModel
        .findById(order.rider_id)
        .select('name vehicle_info')
        .lean();

      const customerDetails = await this.customerModel
        .findById(order.customer_id)
        .select('name phone')
        .lean();

      const doc = new PDFDocument({ margin: 50, size: 'A4' });

      // Page setup
      const pageWidth = doc.page.width;
      const pageHeight = doc.page.height;
      const leftMargin = 50;
      const rightMargin = pageWidth - 50;
      const contentWidth = rightMargin - leftMargin;
      let currentY = 40;

      // -------- Title (ORDER TYPE + SUMMARY) --------
      const orderType = (order.order_type || 'ORDER').toUpperCase();

      doc
        .fontSize(20)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text(`${orderType} ORDER SUMMARY`, { align: 'center' });

      currentY += 50;

      // -------- Divider --------
      doc
        .moveTo(leftMargin, currentY)
        .lineTo(rightMargin, currentY)
        .strokeColor('#cccccc')
        .stroke();
      currentY += 20;

      // -------- ORDER DETAILS --------
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text('ORDER DETAILS', leftMargin, currentY);

      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor('#000')
        .text(`Order ID: `, leftMargin, currentY + 20, { continued: true })
        .font('Helvetica-Bold')
        .text(`${order.order_id || order._id}`)
        .font('Helvetica')

        .font('Helvetica')
        .text(`Date: `, leftMargin, currentY + 35, { continued: true })
        .font('Helvetica-Bold')
        .text(`${new Date(order.createdAt).toLocaleDateString()}`);

      currentY += 90;

      // -------- CUSTOMER INFO --------
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text('CUSTOMER', leftMargin, currentY);

      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .fillColor('#000')
        .text(`Name: `, leftMargin, currentY + 20, { continued: true })
        .font('Helvetica')
        .text(`${customerDetails?.name || 'N/A'}`)
        .font('Helvetica-Bold')
        .text(`Phone: `, leftMargin, currentY + 35, { continued: true })
        .font('Helvetica')
        .text(`${customerDetails?.phone || 'N/A'}`);

      currentY += 70;

      // -------- Pickup & Drop --------
      const pickupAddress = await this.getAddress(
        Number(order.sender_address?.geo_location?.lat),
        Number(order.sender_address?.geo_location?.lng),
        (order.sender_address as any)?.location_id,
      );
      const dropAddress = await this.getAddress(
        Number(order.receiver_address?.geo_location?.lat),
        Number(order.receiver_address?.geo_location?.lng),
        (order.receiver_address as any)?.location_id,
      );

      // Pickup
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text('PICKUP LOCATION', leftMargin, currentY);

      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor('#000')
        .text(pickupAddress || 'Not available', leftMargin, currentY + 20, {
          width: contentWidth,
        });

      currentY += 60;

      // Drop
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text('DROP LOCATION', leftMargin, currentY);

      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor('#000')
        .text(dropAddress || 'Not available', leftMargin, currentY + 20, {
          width: contentWidth,
        });

      currentY += 70;

      // -------- DELIVERY PARTNER --------
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text('DELIVERY PARTNER', leftMargin, currentY);

      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .fillColor('#000')
        .text(`Rider: `, leftMargin, currentY + 20, { continued: true })
        .font('Helvetica')
        .text(`${riderDetails?.name || 'N/A'}`)
        .font('Helvetica-Bold')
        .text(`Vehicle: `, leftMargin, currentY + 35, { continued: true })
        .font('Helvetica')
        .text(`${riderDetails?.vehicle_info?.vehicle_type || 'N/A'}`);

      currentY += 70;

      // -------- BILL SUMMARY --------
      doc
        .rect(leftMargin, currentY, contentWidth, 80)
        .strokeColor('#2c5aa0')
        .lineWidth(1)
        .stroke();

      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#2c5aa0')
        .text('BILL SUMMARY', leftMargin + 10, currentY + 10);

      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .fillColor('#000')
        .text(`Total Amount: `, leftMargin + 10, currentY + 30, {
          continued: true,
        })
        .font('Helvetica')
        .text(`${order.total_amount}`)
        .font('Helvetica-Bold')
        .text(`Payment Mode: `, leftMargin + 200, currentY + 30, {
          continued: true,
        })
        .font('Helvetica')
        .text(`${order.payment_mode?.toUpperCase() || 'N/A'}`)
        .font('Helvetica-Bold')
        .text(`Status: `, leftMargin + 10, currentY + 50, { continued: true })
        .font('Helvetica')
        .text(`${order.status?.toUpperCase() || 'N/A'}`);

      currentY += 120;

      // -------- Footer --------
      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#666')
        .text('This is a computer generated order summary.', {
          align: 'center',
          y: pageHeight - 60,
        });

      // -------- Stream PDF --------
      res.setHeader(
        'Content-Disposition',
        `inline; filename=parcel-summary-${orderId}.pdf`,
      );
      res.setHeader('Content-Type', 'application/pdf');

      doc.pipe(res);
      doc.end();
    } catch (error) {
      console.error('Generate summary failed:', error);
      if (!res.headersSent) {
        res.status(500).json({
          statusCode: 500,
          message: error.message || 'Something went wrong',
          status: 'failure',
          data: null,
        });
      }
    }
  }

  async getOrderCancel24hrsAutomatically() {
    // ------------------ Logistics Orders ------------------
    const logisticsOrders = await this.Order.aggregate([
      { $match: { order_cancel_by: 'cron_job' } },
      {
        $lookup: {
          from: 'riders',
          localField: 'rider_id',
          foreignField: '_id',
          as: 'rider',
        },
      },
      {
        $lookup: {
          from: 'customers',
          localField: 'customer_id',
          foreignField: '_id',
          as: 'customer',
        },
      },
      { $unwind: { path: '$rider', preserveNullAndEmptyArrays: true } },
      { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },

      {
        $project: {
          _id: 1,
          rider_id: 1,
          customer_id: 1,
          sender_address: 1,
          receiver_address: 1,
          billing_detail: 1,
          status: 1,
          total_amount: 1,
          distance: 1,
          rating_to_rider: 1,
          rating_review: 1,
          rider_feedback: 1,
          secure: 1,
          payment_mode: 1,
          order_type: 1,
          createdAt: 1,
          updatedAt: 1,
          tracking_id: 1,
          order_id: 1,
          order_cancel_by: 1,
          customer: {
            name: '$customer.name',
            email: '$customer.email',
            phone: '$customer.phone',
          },
          rider: {
            name: '$rider.name',
            email: '$rider.email',
            phone: '$rider.phone',
            profile_pic: '$rider.profile_pic',
            gender: '$rider.gender',
          },
        },
      },
    ]);

    // ------------------ Food Orders ------------------
    const foodOrders = await this.foodOrderModel
      .find({ order_cancel_by: 'cron_job' })
      .lean();

    const customerIds = [...new Set(foodOrders.map((o) => o.customer_id))];
    const restaurantIds = [...new Set(foodOrders.map((o) => o.restaurant_id))];
    const riderIds = [...new Set(foodOrders.map((o) => o.rider_id))];

    const [customers, restaurants, riders] = await Promise.all([
      this.customerModel.find({ _id: { $in: customerIds } }).lean(),
      this.restaurantModel.find({ _id: { $in: restaurantIds } }).lean(),
      this.riderModel.find({ _id: { $in: riderIds } }).lean(),
    ]);

    const customerMap = new Map(customers.map((c) => [String(c._id), c]));
    const restaurantMap = new Map(restaurants.map((r) => [String(r._id), r]));
    const riderMap = new Map(riders.map((r) => [String(r._id), r]));

    // Enrich cart items with food item info
    const allFoodItemIds = new Set<string>();
    foodOrders.forEach((order) => {
      ((order.cart_items || []) as any[]).forEach((ci) => {
        if (ci.food_item_id) allFoodItemIds.add(ci.food_item_id.toString());
      });
    });

    const foodItems = await this.dishItemModel
      .find({ _id: { $in: Array.from(allFoodItemIds) } })
      .select('_id name image veg_nonveg selling_price')
      .lean();

    const foodItemMap = new Map(
      foodItems.map((item) => [item._id.toString(), item]),
    );

    const enrichedFoodOrders = foodOrders.map((order) => {
      const restaurant = restaurantMap.get(String(order.restaurant_id));
      const coordinates = Array.isArray(restaurant?.location?.coordinates)
        ? restaurant.location.coordinates
        : [];

      return {
        _id: order._id,
        order_type: 'food',
        customer: {
          name: customerMap.get(String(order.customer_id))?.name ?? '',
          email: customerMap.get(String(order.customer_id))?.email ?? '',
          phone: customerMap.get(String(order.customer_id))?.phone ?? '',
        },
        rider: {
          name: riderMap.get(String(order.rider_id))?.name ?? '',
          email: riderMap.get(String(order.rider_id))?.email ?? '',
          phone: riderMap.get(String(order.rider_id))?.phone ?? '',
          profile_pic: riderMap.get(String(order.rider_id))?.profile_pic ?? '',
        },
        status: order.status,
        payment_mode: order.payment_method_id,
        total_amount: order.total_amount,
        refund_amt: order.refund_amt ?? 0,
        refund_status: order.refund_status ?? '',
        cartItems: (order.cart_items || []).map((ci) => {
          const foodItem = foodItemMap.get(ci.food_item_id?.toString()) || {};
          return {
            ...ci,
            food_item_name: (foodItem as any).name || null,
            veg_nonveg: (foodItem as any).veg_nonveg || null,
            selling_price: (foodItem as any)?.selling_price || null,
          };
        }),
        order_id: order.order_id,
        invoice_no: order.invoice_no,
        createdAt: order.createdAt ?? null,
        updatedAt: order.updatedAt ?? null,
        order_cancel_by: order.order_cancel_by ?? null,
        sender_address: {
          note: 'Restaurant Details',
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: {
            lat: coordinates[1] ?? null,
            lng: coordinates[0] ?? null,
          },
        },
        receiver_address: order.delivery_address ?? null,
        billing_detail: {
          delivery_fee: order.delivery_fee ?? 0,
          discount: order.coupon_amount ?? 0,
          distance_fee: order.distance_from_customer ?? 0,
          gst_fee: order.tax_amount ?? 0,
          platform_fee: order.packing_fee ?? 0,
          item_sub_total_amount: order.item_sub_total_amount ?? 0,
          after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
          total_amount: order.total_amount ?? 0,
          coupon_code: order.coupon_code ?? '',
          coupon_amount: order.coupon_amount ?? 0,
          restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
          payment_method_id: order.payment_method_id ?? '',
          transaction_id: order.transaction_id ?? '',
          payment_status: order.payment_status ?? '',
          invoice_no: order.invoice_no ?? '',
          tax_amount: order.tax_amount ?? 0,
        },
        restaurant: {
          _id: restaurant?._id ?? null,
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: coordinates,
          banner: restaurant?.banner ?? '',
        },
      };
    });

    // ------------------ Merge Both Orders ------------------
    const mergedOrders = [...logisticsOrders, ...enrichedFoodOrders];

    return mergedOrders;
  }

  async getCustomerWiseOrderRiderDetails(order_id: string) {
    // Check cache first
    const cached = this.orderRiderDetailsCache.get(order_id);
    const now = Date.now();

    if (cached && now - cached.timestamp < this.ORDER_RIDER_DETAILS_CACHE_TTL) {
      // Return cached data if it's still valid (within 3 seconds)
      return cached.data;
    }

    // Check if there's already a pending query for this order_id
    const pendingQuery = this.pendingQueries.get(order_id);
    if (pendingQuery) {
      // Return the existing promise to prevent duplicate queries
      return pendingQuery;
    }

    // Create a new query promise
    const queryPromise = this.fetchOrderRiderDetailsFromDB(order_id, now);

    // Store the pending query
    this.pendingQueries.set(order_id, queryPromise);

    try {
      const result = await queryPromise;
      return result;
    } finally {
      // Remove from pending queries after completion
      this.pendingQueries.delete(order_id);
    }
  }

  private async fetchOrderRiderDetailsFromDB(order_id: string, timestamp: number) {
    try {
      const order = await this.Order.aggregate([
        {
          $match: { _id: new mongoose.Types.ObjectId(order_id) },
        },
        {
          $lookup: {
            from: 'riders',
            localField: 'rider_id',
            foreignField: '_id',
            as: 'rider',
          },
        },
        {
          $lookup: {
            from: 'customers',
            localField: 'customer_id',
            foreignField: '_id',
            as: 'customer',
          },
        },
        {
          $unwind: { path: '$rider', preserveNullAndEmptyArrays: true },
        },
        {
          $unwind: { path: '$customer', preserveNullAndEmptyArrays: true },
        },
        {
          $project: {
            _id: 1,
            order_number: 1,
            status: 1,
            createdAt: 1,
            'customer._id': 1,
            'customer.name': 1,
            'customer.phone': 1,
            'customer.email': 1,
            'rider._id': 1,
            'rider.name': 1,
            'rider.phone': 1,
            'rider.email': 1,
            'rider.current_location': 1,
          },
        },
      ]);

      if (!order || order.length === 0) {
        throw new Error('Order not found');
      }

      const result = order[0];

      // Store in cache with current timestamp
      this.orderRiderDetailsCache.set(order_id, {
        data: result,
        timestamp: timestamp,
      });

      // Clean up expired cache entries periodically (optional optimization)
      if (this.orderRiderDetailsCache.size > 100) {
        this.cleanExpiredCache();
      }

      return result;
    } catch (error) {
      // Remove from cache if there's an error
      this.orderRiderDetailsCache.delete(order_id);
      throw error;
    }
  }

  // Helper method to clean expired cache entries
  private cleanExpiredCache() {
    const now = Date.now();
    for (const [key, value] of this.orderRiderDetailsCache.entries()) {
      if (now - value.timestamp >= this.ORDER_RIDER_DETAILS_CACHE_TTL) {
        this.orderRiderDetailsCache.delete(key);
      }
    }
  }

  async getNotCompletedOrders() {
    // ------------------ Logistics Orders ------------------
    const logisticsOrders = await this.Order.aggregate([
      {
        $match: {
          status: { $nin: ['completed', 'cancelled', 'deleted', 'rejected'] }, // ❌ exclude these
        },
      },
      {
        $lookup: {
          from: 'riders',
          localField: 'rider_id',
          foreignField: '_id',
          as: 'rider',
        },
      },
      {
        $lookup: {
          from: 'customers',
          localField: 'customer_id',
          foreignField: '_id',
          as: 'customer',
        },
      },
      { $unwind: { path: '$rider', preserveNullAndEmptyArrays: true } },
      { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          rider_id: 1,
          customer_id: 1,
          sender_address: 1,
          receiver_address: 1,
          billing_detail: 1,
          status: 1,
          total_amount: 1,
          distance: 1,
          rating_to_rider: 1,
          rating_review: 1,
          rider_feedback: 1,
          secure: 1,
          payment_mode: 1,
          order_type: 1,
          createdAt: 1,
          updatedAt: 1,
          tracking_id: 1,
          order_id: 1,
          order_cancel_by: 1,
          customer: {
            name: '$customer.name',
            email: '$customer.email',
            phone: '$customer.phone',
          },
          rider: {
            name: '$rider.name',
            email: '$rider.email',
            phone: '$rider.phone',
            profile_pic: '$rider.profile_pic',
            gender: '$rider.gender',
          },
        },
      },
    ]);

    // ------------------ Food Orders ------------------
    const foodOrders = await this.foodOrderModel
      .find({
        status: {
          $nin: ['declined', 'completed', 'cancelled'], // ❌ exclude these
        },
      })
      .lean();

    // The rest of your logic remains the same 👇
    const customerIds = [...new Set(foodOrders.map((o) => o.customer_id))];
    const restaurantIds = [...new Set(foodOrders.map((o) => o.restaurant_id))];
    const riderIds = [...new Set(foodOrders.map((o) => o.rider_id))];

    const [customers, restaurants, riders] = await Promise.all([
      this.customerModel.find({ _id: { $in: customerIds } }).lean(),
      this.restaurantModel.find({ _id: { $in: restaurantIds } }).lean(),
      this.riderModel.find({ _id: { $in: riderIds } }).lean(),
    ]);

    const customerMap = new Map(customers.map((c) => [String(c._id), c]));
    const restaurantMap = new Map(restaurants.map((r) => [String(r._id), r]));
    const riderMap = new Map(riders.map((r) => [String(r._id), r]));

    const allFoodItemIds = new Set<string>();
    foodOrders.forEach((order) => {
      ((order.cart_items || []) as any[]).forEach((ci) => {
        if (ci.food_item_id) allFoodItemIds.add(ci.food_item_id.toString());
      });
    });

    const foodItems = await this.dishItemModel
      .find({ _id: { $in: Array.from(allFoodItemIds) } })
      .select('_id name image veg_nonveg selling_price')
      .lean();

    const foodItemMap = new Map(
      foodItems.map((item) => [item._id.toString(), item]),
    );

    const enrichedFoodOrders = foodOrders.map((order) => {
      const restaurant = restaurantMap.get(String(order.restaurant_id));
      const coordinates = Array.isArray(restaurant?.location?.coordinates)
        ? restaurant.location.coordinates
        : [];

      return {
        _id: order._id,
        order_type: 'food',
        customer: {
          name: customerMap.get(String(order.customer_id))?.name ?? '',
          email: customerMap.get(String(order.customer_id))?.email ?? '',
          phone: customerMap.get(String(order.customer_id))?.phone ?? '',
        },
        rider: {
          name: riderMap.get(String(order.rider_id))?.name ?? '',
          email: riderMap.get(String(order.rider_id))?.email ?? '',
          phone: riderMap.get(String(order.rider_id))?.phone ?? '',
          profile_pic: riderMap.get(String(order.rider_id))?.profile_pic ?? '',
        },
        status: order.status,
        payment_mode: order.payment_method_id,
        total_amount: order.total_amount,
        refund_amt: order.refund_amt ?? 0,
        refund_status: order.refund_status ?? '',
        cartItems: (order.cart_items || []).map((ci) => {
          const foodItem = foodItemMap.get(ci.food_item_id?.toString()) || {};
          return {
            ...ci,
            food_item_name: (foodItem as any).name || null,
            veg_nonveg: (foodItem as any).veg_nonveg || null,
            selling_price: (foodItem as any)?.selling_price || null,
          };
        }),
        order_id: order.order_id,
        invoice_no: order.invoice_no,
        createdAt: order.createdAt ?? null,
        updatedAt: order.updatedAt ?? null,
        order_cancel_by: order.order_cancel_by ?? null,
        sender_address: {
          note: 'Restaurant Details',
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: {
            lat: coordinates[1] ?? null,
            lng: coordinates[0] ?? null,
          },
        },
        receiver_address: order.delivery_address ?? null,
        billing_detail: {
          delivery_fee: order.delivery_fee ?? 0,
          discount: order.coupon_amount ?? 0,
          distance_fee: order.distance_from_customer ?? 0,
          gst_fee: order.tax_amount ?? 0,
          platform_fee: order.packing_fee ?? 0,
          item_sub_total_amount: order.item_sub_total_amount ?? 0,
          after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
          total_amount: order.total_amount ?? 0,
          coupon_code: order.coupon_code ?? '',
          coupon_amount: order.coupon_amount ?? 0,
          restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
          payment_method_id: order.payment_method_id ?? '',
          transaction_id: order.transaction_id ?? '',
          payment_status: order.payment_status ?? '',
          invoice_no: order.invoice_no ?? '',
          tax_amount: order.tax_amount ?? 0,
        },
        restaurant: {
          _id: restaurant?._id ?? null,
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: coordinates,
          banner: restaurant?.banner ?? '',
        },
      };
    });

    // ------------------ Merge Both Orders ------------------
    const mergedOrders = [...logisticsOrders, ...enrichedFoodOrders];

    return mergedOrders;
  }

  async cancelNotCompletedOrderByAdmin(orderId: string, reason: string) {
    const order = await this.Order.findById(orderId);

    // 🟠 1. Check if order exists
    if (!order) {
      return {
        statusCode: 404,
        status: 'failure',
        message: 'Order not found',
      };
    }

    // 🟠 2. Check if order is already finalized
    if (
      ['completed', 'cancelled', 'deleted', 'rejected'].includes(order.status)
    ) {
      return {
        statusCode: 400,
        status: 'failure',
        message: 'Only pending orders can be cancelled',
      };
    }

    // 🟢 3. Update order details
    order.status = 'cancelled';
    order.order_cancel_by = 'admin';
    order.cancellation_reason = reason;
    await order.save();

    // 🟢 4. Make rider available again (if assigned)
    if (order.rider_id) {
      await this.riderModel.findByIdAndUpdate(
        order.rider_id,
        { $set: { availability_status: 'available' } },
        { new: true },
      );
    }

    // 🟢 5. Return standardized response
    return {
      statusCode: 200,
      status: 'success',
      message: 'Order cancelled successfully',
      data: order,
    };
  }

  async GetAllCompletedAndCancelledOrders() {
    // ------------------ Logistics Orders ------------------
    const logisticsOrders = await this.Order.aggregate([
      // {
      //   $match: {
      //     status: { $in: ['completed', 'cancelled', 'deleted', 'rejected'] },
      //   },
      // },
      {
        $lookup: {
          from: 'riders',
          localField: 'rider_id',
          foreignField: '_id',
          as: 'rider',
        },
      },
      {
        $lookup: {
          from: 'customers',
          localField: 'customer_id',
          foreignField: '_id',
          as: 'customer',
        },
      },
      { $unwind: { path: '$rider', preserveNullAndEmptyArrays: true } },
      { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          rider_id: 1,
          customer_id: 1,
          sender_address: 1,
          receiver_address: 1,
          billing_detail: 1,
          status: 1,
          total_amount: 1,
          distance: 1,
          rating_to_rider: 1,
          rating_review: 1,
          rider_feedback: 1,
          secure: 1,
          payment_mode: 1,
          order_type: 1,
          createdAt: 1,
          updatedAt: 1,
          tracking_id: 1,
          customer_pickup_time: 1,
          order_id: 1,
          order_cancel_by: 1,
          customer: {
            name: '$customer.name',
            email: '$customer.email',
            phone: '$customer.phone',
          },
          rider: {
            name: '$rider.name',
            email: '$rider.email',
            phone: '$rider.phone',
            profile_pic: '$rider.profile_pic',
            gender: '$rider.gender',
          },
        },
      },
    ]);

    // ------------------ Food Orders ------------------
    // const foodOrders = await this.foodOrderModel
    //   .find({
    //     status: {
    //       $in: ['declined', 'completed', 'cancelled'],
    //     },
    //   })
    //   .lean();
    const foodOrders = await this.foodOrderModel.find().lean();

    // The rest of your logic remains the same 👇
    const customerIds = [...new Set(foodOrders.map((o) => o.customer_id))];
    const restaurantIds = [...new Set(foodOrders.map((o) => o.restaurant_id))];
    const riderIds = [...new Set(foodOrders.map((o) => o.rider_id))];

    const [customers, restaurants, riders] = await Promise.all([
      this.customerModel.find({ _id: { $in: customerIds } }).lean(),
      this.restaurantModel.find({ _id: { $in: restaurantIds } }).lean(),
      this.riderModel.find({ _id: { $in: riderIds } }).lean(),
    ]);

    const customerMap = new Map(customers.map((c) => [String(c._id), c]));
    const restaurantMap = new Map(restaurants.map((r) => [String(r._id), r]));
    const riderMap = new Map(riders.map((r) => [String(r._id), r]));

    const allFoodItemIds = new Set<string>();
    foodOrders.forEach((order) => {
      ((order.cart_items || []) as any[]).forEach((ci) => {
        if (ci.food_item_id) allFoodItemIds.add(ci.food_item_id.toString());
      });
    });

    const foodItems = await this.dishItemModel
      .find({ _id: { $in: Array.from(allFoodItemIds) } })
      .select('_id name image veg_nonveg selling_price')
      .lean();

    const foodItemMap = new Map(
      foodItems.map((item) => [item._id.toString(), item]),
    );

    const enrichedFoodOrders = foodOrders.map((order) => {
      const restaurant = restaurantMap.get(String(order.restaurant_id));
      const coordinates = Array.isArray(restaurant?.location?.coordinates)
        ? restaurant.location.coordinates
        : [];

      return {
        _id: order._id,
        order_type: 'food',
        customer: {
          name: customerMap.get(String(order.customer_id))?.name ?? '',
          email: customerMap.get(String(order.customer_id))?.email ?? '',
          phone: customerMap.get(String(order.customer_id))?.phone ?? '',
        },
        rider: {
          name: riderMap.get(String(order.rider_id))?.name ?? '',
          email: riderMap.get(String(order.rider_id))?.email ?? '',
          phone: riderMap.get(String(order.rider_id))?.phone ?? '',
          profile_pic: riderMap.get(String(order.rider_id))?.profile_pic ?? '',
        },
        status: order.status,
        payment_mode: order.payment_method_id,
        total_amount: order.total_amount,
        refund_amt: order.refund_amt ?? 0,
        refund_status: order.refund_status ?? '',
        cartItems: (order.cart_items || []).map((ci) => {
          const foodItem = foodItemMap.get(ci.food_item_id?.toString()) || {};
          return {
            ...ci,
            food_item_name: (foodItem as any).name || null,
            veg_nonveg: (foodItem as any).veg_nonveg || null,
            selling_price: (foodItem as any)?.selling_price || null,
          };
        }),
        order_id: order.order_id,
        invoice_no: order.invoice_no,
        createdAt: order.createdAt ?? null,
        updatedAt: order.updatedAt ?? null,
        order_cancel_by: order.order_cancel_by ?? null,
        sender_address: {
          note: 'Restaurant Details',
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: {
            lat: coordinates[1] ?? null,
            lng: coordinates[0] ?? null,
          },
        },
        receiver_address: order.delivery_address ?? null,
        billing_detail: {
          delivery_fee: order.delivery_fee ?? 0,
          discount: order.coupon_amount ?? 0,
          distance_fee: order.distance_from_customer ?? 0,
          gst_fee: order.tax_amount ?? 0,
          platform_fee: order.packing_fee ?? 0,
          item_sub_total_amount: order.item_sub_total_amount ?? 0,
          after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
          total_amount: order.total_amount ?? 0,
          coupon_code: order.coupon_code ?? '',
          coupon_amount: order.coupon_amount ?? 0,
          restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
          payment_method_id: order.payment_method_id ?? '',
          transaction_id: order.transaction_id ?? '',
          payment_status: order.payment_status ?? '',
          invoice_no: order.invoice_no ?? '',
          tax_amount: order.tax_amount ?? 0,
        },
        restaurant: {
          _id: restaurant?._id ?? null,
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: coordinates,
          banner: restaurant?.banner ?? '',
        },
      };
    });

    // ------------------ Merge Both Orders ------------------
    const mergedOrders = [...logisticsOrders, ...enrichedFoodOrders];

    // Sort by createdAt descending (latest first)
    mergedOrders.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateB - dateA; // descending order
    });

    return mergedOrders;
  }

  async ViewCompletedAndCancelledOrder(id: string) {
    // ------------------ Logistics Orders ------------------
    const logisticsOrders = await this.Order.aggregate([
      {
        $match: {
          _id: id ? new mongoose.Types.ObjectId(id) : { $exists: true },
        },
      },
      {
        $lookup: {
          from: 'riders',
          localField: 'rider_id',
          foreignField: '_id',
          as: 'rider',
        },
      },
      {
        $lookup: {
          from: 'customers',
          localField: 'customer_id',
          foreignField: '_id',
          as: 'customer',
        },
      },
      { $unwind: { path: '$rider', preserveNullAndEmptyArrays: true } },
      { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          rider_id: 1,
          customer_id: 1,
          sender_address: 1,
          receiver_address: 1,
          billing_detail: 1,
          status: 1,
          total_amount: 1,
          distance: 1,
          rating_to_rider: 1,
          rating_review: 1,
          rider_feedback: 1,
          secure: 1,
          payment_mode: 1,
          order_type: 1,
          createdAt: 1,
          updatedAt: 1,
          tracking_id: 1,
          customer_pickup_time: 1,
          admin_commission_amount: 1,
          order_id: 1,
          order_cancel_by: 1,
          customer: {
            name: '$customer.name',
            email: '$customer.email',
            phone: '$customer.phone',
          },
          rider: {
            name: '$rider.name',
            email: '$rider.email',
            phone: '$rider.phone',
            profile_pic: '$rider.profile_pic',
            gender: '$rider.gender',
          },
        },
      },
    ]);

    // ------------------ Food Orders ------------------
    const foodOrders = await this.foodOrderModel
      .find({
        _id: id ? new mongoose.Types.ObjectId(id) : { $exists: true },
      })
      .lean();

    // The rest of your logic remains the same 👇
    const customerIds = [...new Set(foodOrders.map((o) => o.customer_id))];
    const restaurantIds = [...new Set(foodOrders.map((o) => o.restaurant_id))];
    const riderIds = [...new Set(foodOrders.map((o) => o.rider_id))];

    const [customers, restaurants, riders] = await Promise.all([
      this.customerModel.find({ _id: { $in: customerIds } }).lean(),
      this.restaurantModel.find({ _id: { $in: restaurantIds } }).lean(),
      this.riderModel.find({ _id: { $in: riderIds } }).lean(),
    ]);

    const customerMap = new Map(customers.map((c) => [String(c._id), c]));
    const restaurantMap = new Map(restaurants.map((r) => [String(r._id), r]));
    const riderMap = new Map(riders.map((r) => [String(r._id), r]));

    const allFoodItemIds = new Set<string>();
    foodOrders.forEach((order) => {
      ((order.cart_items || []) as any[]).forEach((ci) => {
        if (ci.food_item_id) allFoodItemIds.add(ci.food_item_id.toString());
      });
    });

    const foodItems = await this.dishItemModel
      .find({ _id: { $in: Array.from(allFoodItemIds) } })
      .select('_id name image veg_nonveg selling_price')
      .lean();

    const foodItemMap = new Map(
      foodItems.map((item) => [item._id.toString(), item]),
    );

    const enrichedFoodOrders = foodOrders.map((order) => {
      const restaurant = restaurantMap.get(String(order.restaurant_id));
      const coordinates = Array.isArray(restaurant?.location?.coordinates)
        ? restaurant.location.coordinates
        : [];

      return {
        _id: order._id,
        order_type: 'food',
        customer: {
          name: customerMap.get(String(order.customer_id))?.name ?? '',
          email: customerMap.get(String(order.customer_id))?.email ?? '',
          phone: customerMap.get(String(order.customer_id))?.phone ?? '',
        },
        rider: {
          name: riderMap.get(String(order.rider_id))?.name ?? '',
          email: riderMap.get(String(order.rider_id))?.email ?? '',
          phone: riderMap.get(String(order.rider_id))?.phone ?? '',
          profile_pic: riderMap.get(String(order.rider_id))?.profile_pic ?? '',
        },
        status: order.status,
        payment_mode: order.payment_method_id,
        total_amount: order.total_amount,
        refund_amt: order.refund_amt ?? 0,
        refund_status: order.refund_status ?? '',
        status_timing: order.status_timing || {},
        cartItems: (order.cart_items || []).map((ci) => {
          const foodItem = foodItemMap.get(ci.food_item_id?.toString()) || {};
          return {
            ...ci,
            food_item_name: (foodItem as any).name || null,
            veg_nonveg: (foodItem as any).veg_nonveg || null,
            selling_price: (foodItem as any)?.selling_price || null,
          };
        }),
        order_id: order.order_id,
        invoice_no: order.invoice_no,
        createdAt: order.createdAt ?? null,
        updatedAt: order.updatedAt ?? null,
        order_cancel_by: order.order_cancel_by ?? null,
        sender_address: {
          note: 'Restaurant Details',
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: {
            lat: coordinates[1] ?? null,
            lng: coordinates[0] ?? null,
          },
        },
        receiver_address: order.delivery_address ?? null,
        billing_detail: {
          delivery_fee: order.delivery_fee ?? 0,
          discount: order.coupon_amount ?? 0,
          distance_fee: order.distance_from_customer ?? 0,
          gst_fee: order.tax_amount ?? 0,
          platform_fee: order.packing_fee ?? 0,
          item_sub_total_amount: order.item_sub_total_amount ?? 0,
          after_discount_sub_amt: order.after_discount_sub_amt ?? 0,
          total_amount: order.total_amount ?? 0,
          coupon_code: order.coupon_code ?? '',
          coupon_amount: order.coupon_amount ?? 0,
          restaurant_charge_amount: order.restaurant_charge_amount ?? 0,
          payment_method_id: order.payment_method_id ?? '',
          transaction_id: order.transaction_id ?? '',
          payment_status: order.payment_status ?? '',
          invoice_no: order.invoice_no ?? '',
          tax_amount: order.tax_amount ?? 0,
        },
        restaurant: {
          _id: restaurant?._id ?? null,
          name: restaurant?.name ?? '',
          phone: restaurant?.phone ?? '',
          address: restaurant?.address ?? '',
          geo_location: coordinates,
          banner: restaurant?.banner ?? '',
        },
      };
    });

    // ------------------ Merge Both Orders ------------------
    const mergedOrders = [...logisticsOrders, ...enrichedFoodOrders];
    return mergedOrders;
  }

  /**
   * Fast Google Maps direction logs - saves asynchronously (fire and forget)
   * Returns immediately without waiting for database save
   */
  async directionGoogleMapLogsHit(body: any) {
    const { orderId, type, apiName } = body;

    // Validate required fields
    if (!orderId || !type || !apiName) {
      return {
        statusCode: 400,
        status: 'failure',
        message: 'Missing required fields: orderId, type, or apiName',
      };
    }

    // Fire and forget - save to database asynchronously without blocking
    this.googleMapDirectionLogModel
      .create({
        orderId,
        type,
        apiName,
      })
      .catch((error) => {
        // Log error but don't throw - this is fire and forget
        console.error('Error saving Google Maps direction log:', error);
      });

    // Return immediately for fast response
    return {
      statusCode: 200,
      status: 'success',
      message: 'Google Maps direction log queued for saving',
    };
  }

  async directionGoogleMapLogsFetch(orderId: string) {
    return this.googleMapDirectionLogModel.find({ orderId }).lean();
  }

  async directionGoogleMapLogsWithoutOrderId() {
    return await this.googleMapDirectionLogModel
      .find({ orderId: 'Without Order Id' })
      .sort({ createdAt: -1 }) // latest first
      .limit(100) // limit to last 100 logs
      .lean();
  }
}
