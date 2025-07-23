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
import mongoose, { Model } from 'mongoose';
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
import {
  PaymentOrder,
  PaymentOrderDocument,
} from 'src/payment/schemas/order.schema';
import { lastValueFrom } from 'rxjs';
import { HttpService } from '@nestjs/axios';
import { Restaurant } from 'src/food/restaurant/entities/restaurant.entity';
import { FoodOrder } from 'src/food/food-order/entities/food-order.entity';
//const { nanoid } = require('nanoid');
@Injectable()
export class ParcelService {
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

    @InjectModel('FoodOrder') private readonly foodOrderModel: Model<FoodOrder>,
  ) {}
  // async create(createParcelDto: any, request: any) {
  //   const sender_address = createParcelDto.sender_address.geo_location;
  //   const receiver_address = createParcelDto.receiver_address.geo_location;

  //   // let pendingOrder=this.Order.findOne({"customer_id":request.user.id,"status":'pending'})
  //   //  if(pendingOrder){
  //   //     return "PENDING_ORDER";
  //   //  }
  //   let distance = await this.getRemainingDistence(
  //     sender_address.lat,
  //     sender_address.lng,
  //     receiver_address.lat,
  //     receiver_address.lng,
  //   );
  //   distance = distance / 1000;
  //   let detail = createParcelDto.billing_detail;
  //   let amount =
  //     detail.delivery_fee * distance + detail.platform_fee - detail.discount;
  //   amount = amount + (amount * 18) / 100;
  //   createParcelDto.total_amount = Math.round(amount);
  //   createParcelDto.distance = distance;
  //   const uuid = uuidv4();
  //   let hash = crypto
  //     .createHash('sha256')
  //     .update(uuid)
  //     .digest('hex')
  //     .substring(0, 16);
  //   createParcelDto.order_id = 'ORD-' + hash; //"ORD-"+nanoid(10);
  //   let data: any = await new this.Order({
  //     ...createParcelDto,
  //     customer_id: new mongoose.Types.ObjectId(request.user.id),
  //   }).save();
  //   let parcel = await this.Order.aggregate([
  //     {
  //       $match: { _id: new mongoose.Types.ObjectId(data._id) },
  //     },
  //     {
  //       $lookup: {
  //         from: 'customers',
  //         localField: 'customer_id',
  //         foreignField: '_id',
  //         as: 'customer',
  //       },
  //     },
  //     {
  //       $unwind: {
  //         path: '$customer',
  //         preserveNullAndEmptyArrays: true, // Optional: keep parcels with no matching riders
  //       },
  //     },
  //     {
  //       $project: {
  //         _id: 1,
  //         customer_id: 1,
  //         rider_id: 1,
  //         sender_address: 1,
  //         receiver_address: 1,
  //         billing_detail: 1,
  //         weight: 1,
  //         type: 1,
  //         order_type: 1,
  //         status: 1,
  //         total_amount: 1,
  //         distance: 1,
  //         order_id: 1,
  //         payment_mode: 1,
  //         secure: 1,
  //         customer: {
  //           _id: '$customer._id',
  //           name: '$customer.name',
  //           email: '$customer.email',
  //           phone: '$customer.phone',
  //           current_location: '$customer.current_location',
  //           profile_pic: '$customer.profile_pic',
  //         },
  //       },
  //     },
  //   ]);
  //   return parcel ? parcel[0] : data;
  // }

  ///  Created order
  async create(createParcelDto: any, request: any) {
    try {
      const { sender_address, receiver_address, billing_detail, order_type } =
        createParcelDto;
      const customerId = new mongoose.Types.ObjectId(request.user.id);

      // try {
      //   const result = await this.Order.deleteMany({
      //     status: 'pending',
      // });
      //   console.log(`Deleted ${result.deletedCount} pending orders.`);
      // } catch (error) {
      //   console.error('Error deleting pending orders:', error);
      // }

      // Check if a pending order exists for the same customer and order type
      const pendingOrder = await this.Order.findOne({
        customer_id: customerId,
        status: 'pending',
        order_type: order_type,
      })
        .populate(
          'customer_id',
          'name email phone current_location profile_pic',
        ) // Get customer details
        .lean();

      if (pendingOrder) {
        return {
          statusCode: 409,
          data: pendingOrder,
          message: 'A pending order of this type already exists.',
          status: 'failure',
        };
      }

      // Calculate distance in km
      // const distance =
      //   (await this.getRemainingDistence(
      //     sender_address.geo_location.lat,
      //     sender_address.geo_location.lng,
      //     receiver_address.geo_location.lat,
      //     receiver_address.geo_location.lng,
      //   )) / 1000;

      // Calculate total amount old code
      // let amount =
      //   billing_detail.delivery_fee * distance +
      //   billing_detail.platform_fee -
      //   billing_detail.discount;
      // amount += (amount * billing_detail.gst) / 100; // Adding 18% tax
      // createParcelDto.total_amount = Math.round(amount);
      // createParcelDto.distance = distance;

      // Helper function
      function calculateRate(
        distance: number,
        ranges: { max: number; rate: number }[],
      ): number {
        for (const range of ranges) {
          if (distance <= range.max) return range.rate;
        }
        return ranges[ranges.length - 1].rate;
      }

      // Calculate distance in km
      const distance =
        (await this.getRemainingDistence(
          sender_address.geo_location.lat,
          sender_address.geo_location.lng,
          receiver_address.geo_location.lat,
          receiver_address.geo_location.lng,
        )) / 1000;

      // Check if distance exceeds 30km
      const maxDistance = parseFloat(
        process.env.MAX_DELIVERY_DISTANCE_KM || '30',
      );
      if (distance > maxDistance) {
        return {
          statusCode: 400,
          data: null,
          message:
            'We currently operate within a 30 kilometer service range. Please ensure the pickup and drop-off locations are within this distance',
          status: 'failure',
        };
      }

      // Define rate slabs
      const deliveryFeeRate = calculateRate(distance, [
        { max: 4, rate: 2 },
        { max: 6, rate: 2 },
        { max: 100, rate: 4 },
      ]);

      const distanceFeeRate = calculateRate(distance, [
        { max: 4, rate: 8 },
        { max: 6, rate: 10 },
        { max: 100, rate: 12 },
      ]);

      // Calculate fees
      const delivery_fee = deliveryFeeRate * distance;
      const distance_fee = distanceFeeRate * distance;
      const platform_fee = parseFloat(process.env.PLATFORM_FEE || '1.5');
      const discount = 0;
      const gst = parseFloat(process.env.GST || '18');

      // Total calculation
      let amount = delivery_fee + distance_fee + platform_fee - discount;

      const gst_fee = (amount * gst) / 100; // GST applied on subtotal

      //adding gst fee into amount
      amount += gst_fee; // Add GST to total amount

      // Assign to DTO
      createParcelDto.billing_detail = {
        delivery_fee: Math.round(delivery_fee),
        distance_fee: Math.round(distance_fee),
        platform_fee,
        discount,
        gst_fee,
      };

      createParcelDto.total_amount = Math.round(amount);
      createParcelDto.distance = distance;

      // Generate unique order ID
      createParcelDto.order_id =
        'ORD-' +
        crypto
          .createHash('sha256')
          .update(uuidv4() + Date.now().toString()) // Ensuring uniqueness
          .digest('hex')
          .substring(0, 16);

      // Save order
      const order = await new this.Order({
        ...createParcelDto,
        customer_id: customerId,
      }).save();

      // Fetch saved order with customer details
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
            createdAt: 1, // Include timestamp in response
            currentTimestamp: new Date(), // Add current timestamp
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

      const successMessage = `${order_type || 'Order'} created successfully`;
      return {
        statusCode: 200,
        data: parcel.length ? parcel[0] : order,
        message:
          successMessage.charAt(0).toUpperCase() + successMessage.slice(1),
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

  /// Update order   by Shivendra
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

      const maxDistance = parseFloat(
        process.env.MAX_DELIVERY_DISTANCE_KM || '30',
      );
      if (distance > maxDistance) {
        return {
          statusCode: 400,
          data: null,
          message:
            'We currently operate within a 30 kilometer service range. Please ensure the pickup and drop-off locations are within this distance',
          status: 'failure',
        };
      }
      /**
       * Calculates the applicable rate based on the given distance using predefined distance tiers.
       * Each tier defines a maximum distance (`max`) and the rate to be applied up to that distance.
       * Returns the first matching rate where the distance is less than or equal to `max`.
       * If the distance exceeds all defined ranges, returns the rate from the last tier.
       *
       * @param distance - The distance in kilometers
       * @param ranges - An array of objects containing `max` distance and corresponding `rate`
       * @returns The applicable rate for the given distance
       */
      function calculateRate(
        distance: number,
        ranges: { max: number; rate: number }[],
      ): number {
        for (const range of ranges) {
          if (distance <= range.max) return range.rate;
        }
        return ranges[ranges.length - 1].rate;
      }

      const deliveryFeeRate = calculateRate(distance, [
        { max: 4, rate: 2 },
        { max: 6, rate: 2 },
        { max: 100, rate: 4 },
      ]);

      const distanceFeeRate = calculateRate(distance, [
        { max: 4, rate: 8 },
        { max: 6, rate: 10 },
        { max: 100, rate: 12 },
      ]);
      // Calculate fees
      const delivery_fee = deliveryFeeRate * distance;
      const distance_fee = distanceFeeRate * distance;
      const platform_fee = parseFloat(process.env.PLATFORM_FEE || '1.5');
      const discount = 0;
      const gst = parseFloat(process.env.GST || '18');

      // console.log('--- Billing Calculation Logs ---');
      // console.log('Delivery Fee Rate:', deliveryFeeRate);
      // console.log('Distance Fee Rate:', distanceFeeRate);
      // console.log('Distance:', distance);
      // console.log('Delivery Fee:', delivery_fee);
      // console.log('Distance Fee:', distance_fee);
      // console.log('Platform Fee:', platform_fee);
      // console.log('Discount:', discount);
      // console.log('GST (%):', gst);

      let amount = delivery_fee + distance_fee + platform_fee - discount;
      const gst_fee = (amount * gst) / 100;
      amount += gst_fee;

      // console.log('Amount before GST:', amount);
      // console.log('GST Fee:', gst_fee);

      createParcelDto.billing_detail = {
        delivery_fee: Math.round(delivery_fee),
        distance_fee: Math.round(distance_fee),
        platform_fee,
        discount,
        gst_fee,
      };
      // console.log('Final Billing Detail:', createParcelDto.billing_detail);

      createParcelDto.total_amount = Math.round(amount);
      createParcelDto.distance = distance;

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

  // async update(id, data, customer_id) {
  //   let otp1 = 1234; //generateNumericOtp(4);
  //   let otp2 = 1234; //generateNumericOtp(4);
  //   return await this.Order.findOneAndUpdate(
  //     {
  //       _id: new mongoose.Types.ObjectId(id),
  //       customer_id: new mongoose.Types.ObjectId(customer_id),
  //     },
  //     {
  //       $set: {
  //         status: 'find-rider',
  //         payment_mode: data.payment_mode,
  //         parcel_otp: { sender_otp: otp1, receiver_otp: otp2 },
  //       },
  //     },
  //     {
  //       new: true,
  //     },
  //   );
  // }

  async update(parcel_id, data, userPayload) {
    // console.log('📦 Inside update() - JWT user payload:', userPayload); // 🔍 Log user
    const customer_id = userPayload.sub;
    const customerPhone = userPayload.phone;
    const otp1 = 1234; //generateNumericOtp(4);
    const otp2 = 1234; //generateNumericOtp(4);

    // console.log('Step 1: Generated OTPs:', otp1, otp2);

    const query = {
      _id: new mongoose.Types.ObjectId(parcel_id),
      customer_id: new mongoose.Types.ObjectId(customer_id),
    };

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
    console.log('Step 2: Updated Order:', updatedOrder);

    if (!updatedOrder) {
      console.log('❌ Order update failed or not found');
      return null;
    }

    // Use phone from login JWT instead of sender_address.phone
    // if (customerPhone) {
    //   console.log('Step 3: Sending sender OTP to', customerPhone);
    //   await this.sendSmsOtp(otp1, customerPhone, 'parcel_sender_otp');
    // } else {
    //   console.log('❌ Sender phone missing from login');
    // }

    // Use receiver phone from DB
    // if (updatedOrder?.receiver_address?.phone) {
    //   console.log(
    //     'Step 4: Sending receiver OTP to',
    //     updatedOrder.receiver_address.phone,
    //   );
    //   await this.sendSmsOtp(
    //     otp2,
    //     updatedOrder.receiver_address.phone,
    //     'parcel_receiver_otp',
    //   );
    // } else {
    //   console.log('❌ Receiver phone missing');
    // }

    console.log('Step 5: Returning updated order');
    return updatedOrder;
  }

  async sendSmsOtp(otp: number, mobile: number, otp_type: string) {
    try {
      const key = process.env.SMS_API_KEY;
      const mob = `+91${mobile}`;
      const url = `https://2factor.in/API/V1/${key}/SMS/${mob}/${otp}/${otp_type}`;

      //   console.log('📤 Sending SMS to:', url);

      const response = await lastValueFrom(this.httpService.get<any>(url));

      //   console.log('✅ SMS sent. Response:', response.data);
      return response.data;
    } catch (error) {
      console.error(
        '❌ SMS OTP send error:',
        error?.response?.data || error.message,
      );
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
  //   if (type == 'customer') {
  //     if (order_type != 'all') {
  //       match.customer_id = new mongoose.Types.ObjectId(id);
  //       match.order_type = order_type;
  //     } else {
  //       match.customer_id = new mongoose.Types.ObjectId(id);
  //     }
  //     match.status = { $nin: ['deleted', 'pending'] };
  //     return await this.Order.aggregate([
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
  //           sender_address: 1, // Assuming you want to keep the Object
  //           receiver_address: 1, // Assuming you want to keep the Object
  //           billing_detail: 1, // Assuming you want to keep the Object
  //           status: 1,
  //           total_amount: 1,
  //           distance: 1,
  //           rating_to_rider: 1,
  //           rating_review: 1,
  //           rider_feedback: 1,
  //           payment_mode: 1,
  //           order_type: 1,
  //           secure: 1,
  //           createdAt: 1,
  //           rider: { $arrayElemAt: ['$rider', 0] },
  //           tracking_id: 1,
  //           order_id: 1,
  //         },
  //       },
  //       {
  //         $project: {
  //           _id: 1,
  //           rider_id: 1,
  //           weight: 1,
  //           customer_id: 1,
  //           sender_address: 1, // Assuming you want to keep the Object
  //           receiver_address: 1, // Assuming you want to keep the Object
  //           billing_detail: 1, // Assuming you want to keep the Object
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
  //           rider: {
  //             name: '$rider.name',
  //             // last_name: '$rider.last_name',
  //             email: '$rider.email',
  //             phone: '$rider.phone',
  //             profile_pic: '$rider.profile_pic',
  //             gender: '$rider.gender',
  //           },
  //           tracking_id: 1,
  //           order_id: 1,
  //         },
  //       },
  //       {
  //         $sort: { createdAt: -1 },
  //       },
  //       {
  //         $limit: limit,
  //       },
  //     ]);
  //   } else {
  //     if (order_type != 'all') {
  //       match.rider_id = new mongoose.Types.ObjectId(id);
  //       match.order_type = order_type;
  //       console.log(match);
  //     } else {
  //       match.rider_id = new mongoose.Types.ObjectId(id);
  //     }
  //     return await this.Order.aggregate([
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
  //           sender_address: 1, // Assuming you want to keep the Object
  //           receiver_address: 1, // Assuming you want to keep the Object
  //           billing_detail: 1, // Assuming you want to keep the Object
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
  //           customer: { $arrayElemAt: ['$customer', 0] }, // Get the first customer object directly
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
  //           customer: {
  //             _id: '$customer._id',
  //             email: '$customer.email',
  //             isDeleted: '$customer.isDeleted',
  //             gender: '$customer.gender',
  //             name: '$customer.name',
  //             profile_pic: '$customer.profile_pic',
  //             phone: '$customer.phone',
  //           },
  //         },
  //       },
  //       {
  //         $sort: { createdAt: -1 },
  //       },
  //       { $limit: limit },
  //     ]);
  //   }
  // }
  async ParcelsOfUser(id, type, order_type, limit: number = 10) {
    let match: { [key: string]: any } = {};
    const isAll = order_type === 'all';

    if (type === 'customer') {
      if (!isAll) {
        match.customer_id = new mongoose.Types.ObjectId(id);
        match.order_type = order_type;
      } else {
        match.customer_id = new mongoose.Types.ObjectId(id);
      }

      match.status = { $nin: ['deleted', 'pending'] };

      const parcelOrders = await this.Order.aggregate([
        { $match: match },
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
            rider_id: 1,
            weight: 1,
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
            tracking_id: 1,
            order_id: 1,
            rider: {
              name: { $arrayElemAt: ['$rider.name', 0] },
              email: { $arrayElemAt: ['$rider.email', 0] },
              phone: { $arrayElemAt: ['$rider.phone', 0] },
              profile_pic: { $arrayElemAt: ['$rider.profile_pic', 0] },
              gender: { $arrayElemAt: ['$rider.gender', 0] },
            },
          },
        },
        { $sort: { createdAt: -1 } },
        ...(isAll ? [] : [{ $limit: limit }]),
      ]);

      // ---------------- START: New Code for Customer Food Orders ----------------
      let enrichedFoodOrders = [];

      if (order_type === 'food' || isAll) {
        const foodOrders = await this.foodOrderModel
          .find({
            customer_id: id,
            status: { $in: ['completed', 'declined', 'cancelled'] },
          })
          .sort({ createdAt: -1 })
          .limit(isAll ? 100 : limit)
          .lean();

        console.log('[Customer] Food orders fetched:', foodOrders.length);

        const customerIds = [...new Set(foodOrders.map((o) => o.customer_id))];
        const restaurantIds = [
          ...new Set(foodOrders.map((o) => o.restaurant_id)),
        ];

        const [customers, restaurants] = await Promise.all([
          this.customerModel.find({ _id: { $in: customerIds } }).lean(),
          this.restaurantModel.find({ _id: { $in: restaurantIds } }).lean(),
        ]);

        console.log('[Customer] Customers found:', customers.length);
        console.log('[Customer] Restaurants found:', restaurants.length);

        const restaurantMap = new Map(
          restaurants.map((r) => [String(r._id), r]),
        );

        enrichedFoodOrders = foodOrders.map((order) => {
          const restaurant = restaurantMap.get(String(order.restaurant_id));
          const coordinates = Array.isArray(restaurant?.location?.coordinates)
            ? restaurant.location.coordinates
            : [];

          // if (!order.createdAt) {
          //   console.warn(
          //     '[Customer] Missing createdAt in food order:',
          //     order._id,
          //   );
          // }

          return {
            _id: order._id,
            order_type: 'food',
            customer_id: order.customer_id,
            status: order.status,
            payment_mode: order.payment_method_id,
            total_amount: order.total_amount,
            cartItems: order.cart_items,
            order_id: order.order_id,
            invoice_no: order.invoice_no,
            createdAt: order.createdAt ?? null,
            updatedAt: order.updatedAt ?? null,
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
              tax_amount: order.tax_amount ?? '',
            },
            restaurant: {
              _id: restaurant?._id ?? null,
              name: restaurant?.name ?? '',
              phone: restaurant?.phone ?? '',
              address: restaurant?.address ?? '',
              geo_location: coordinates,
              banner: restaurant?.banner ?? '',
            },
            food_rating: order.food_rating ?? 0,
            food_review: order.food_review ?? 0,
            packaging_rating: order.packaging_rating ?? 0,
            taste_rating: order.taste_rating ?? 0,
            value_rating: order.value_rating ?? 0,
            //   createdAt: order.createdAt,
          };
        });

        console.log(
          '[Customer] Enriched food orders:',
          enrichedFoodOrders.length,
        );
      }
      // ---------------- END: New Code for Customer Food Orders ----------------

      const allCustomerOrders = [
        ...parcelOrders,
        ...enrichedFoodOrders.filter(Boolean),
      ];

      console.log(
        '[Customer] Total merged orders (parcel + food):',
        allCustomerOrders.length,
      );

      return allCustomerOrders
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
        .slice(0, limit);
    } else {
      if (!isAll) {
        match.rider_id = new mongoose.Types.ObjectId(id);
        match.order_type = order_type;
      } else {
        match.rider_id = new mongoose.Types.ObjectId(id);
      }

      const parcelOrRideOrders = await this.Order.aggregate([
        { $match: match },
        {
          $lookup: {
            from: 'customers',
            localField: 'customer_id',
            foreignField: '_id',
            as: 'customer',
          },
        },
        {
          $project: {
            _id: 1,
            rider_id: 1,
            weight: 1,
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
            tracking_id: 1,
            customer: {
              _id: { $arrayElemAt: ['$customer._id', 0] },
              email: { $arrayElemAt: ['$customer.email', 0] },
              isDeleted: { $arrayElemAt: ['$customer.isDeleted', 0] },
              gender: { $arrayElemAt: ['$customer.gender', 0] },
              name: { $arrayElemAt: ['$customer.name', 0] },
              profile_pic: { $arrayElemAt: ['$customer.profile_pic', 0] },
              phone: { $arrayElemAt: ['$customer.phone', 0] },
            },
          },
        },
        { $sort: { createdAt: -1 } },
        ...(isAll ? [] : [{ $limit: limit }]),
      ]);

      // ---------------- START: New Code for Rider Food Orders ----------------
      let enrichedFoodOrders = [];

      if (order_type === 'food' || isAll) {
        const foodOrders = await this.foodOrderModel
          .find({
            rider_id: id,
            status: { $in: ['completed', 'declined', 'cancelled'] },
          })
          .sort({ createdAt: -1 })
          .limit(isAll ? 100 : limit)
          .lean();

        console.log('[Rider] Food orders fetched:', foodOrders.length);

        const customerIds = [...new Set(foodOrders.map((o) => o.customer_id))];
        const restaurantIds = [
          ...new Set(foodOrders.map((o) => o.restaurant_id)),
        ];

        const [customers, restaurants] = await Promise.all([
          this.customerModel.find({ _id: { $in: customerIds } }).lean(),
          this.restaurantModel.find({ _id: { $in: restaurantIds } }).lean(),
        ]);

        console.log('[Rider] Customers found:', customers.length);
        console.log('[Rider] Restaurants found:', restaurants.length);

        const customerMap = new Map(customers.map((c) => [String(c._id), c]));
        const restaurantMap = new Map(
          restaurants.map((r) => [String(r._id), r]),
        );

        enrichedFoodOrders = foodOrders.map((order) => {
          const customer = customerMap.get(String(order.customer_id));
          const restaurant = restaurantMap.get(String(order.restaurant_id));
          if (!customer || !restaurant) {
            console.warn(
              '[Rider] Missing customer or restaurant for food order:',
              order._id,
            );
            return null;
          }

          const coordinates = Array.isArray(restaurant?.location?.coordinates)
            ? restaurant.location.coordinates
            : [];

          // if (!order.createdAt) {
          //   console.warn('[Rider] Missing createdAt in food order:', order._id);
          // }

          return {
            _id: order._id,
            order_type: 'food',
            status: order.status,
            rider_id: order.rider_id,
            customer_id: order.customer_id,
            cartItems: order.cart_items,
            order_id: order.order_id,
            invoice_no: order.invoice_no,
            createdAt: order.createdAt ?? null,
            updatedAt: order.updatedAt ?? null,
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
              tax_amount: order.tax_amount ?? '',
            },
            total_amount: order.total_amount,
            payment_mode: order.payment_method_id,
            customer: {
              _id: customer._id,
              name: customer.name,
              email: customer.email,
              phone: customer.phone,
              profile_pic: customer.profile_pic,
            },
            restaurant: {
              _id: restaurant._id,
              name: restaurant.name,
              phone: restaurant.phone,
              address: restaurant.address,
              geo_location: coordinates,
              banner: restaurant.banner ?? '',
            },
            //   createdAt: order.createdAt,
          };
        });

        console.log('[Rider] Enriched food orders:', enrichedFoodOrders.length);
      }
      // ---------------- END: New Code for Rider Food Orders ----------------

      const allRiderOrders = [
        ...parcelOrRideOrders,
        ...enrichedFoodOrders.filter(Boolean),
      ];
      console.log(
        '[Rider] Total merged orders (parcel + food):',
        allRiderOrders.length,
      );

      return allRiderOrders
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )
        .slice(0, limit);
    }
  }

  /*****Rider accepted the order **** */
  // async riderAcceptOrder(riderAcceptOrderDto, user) {
  //   let rinfo = await this.riderService.getLoggedInRiderInfo(user.id);
  //   // checking rider can accept ride or not
  //   const canAcceptViaWallet = await this.walletService.canAcceptRide(
  //     user.id,
  //     user,
  //   );
  //   console.log(canAcceptViaWallet, 'canAcceptViaWalletcanAcceptViaWallet');
  //   //as of client need to check topup should not work in this case right now,
  //   // const canAcceptViaTopup = await this.topupService.canAcceptRide(user.id);

  //   if (!canAcceptViaWallet) {
  //     throw new BadRequestException({
  //       statusCode: 400,
  //       status: 'error',
  //       message: 'Insufficient balance. Please recharge your wallet.',
  //     });
  //   }
  //   // if (!canAcceptViaTopup) {
  //   //   throw new BadRequestException({
  //   //     statusCode: 400,
  //   //     status: 'error',
  //   //     message: 'Your top-up has expired or your ride acceptance limit has been reached.',
  //   //   });
  //   // }

  //   //  console.log('rider status', rinfo);
  //   if (rinfo.availability_status != 'available' || rinfo.is_online == false) {
  //     return 'UNAVAILABLE';
  //   }

  //   let u = await this.Order.findOneAndUpdate(
  //     {
  //       _id: new mongoose.Types.ObjectId(riderAcceptOrderDto.parcel_id),
  //       //   status: 'find-rider',
  //       status: { $in: ['find-rider', 'pending'] }, // ✅ match either status
  //     },
  //     {
  //       $set: {
  //         rider_id: new mongoose.Types.ObjectId(user.id),
  //         status: 'accepted',
  //       },
  //     },
  //     {
  //       new: true,
  //     },
  //   );
  //   if (!u) {
  //     return 'ALREADY_ACCEPTED';
  //   }
  //   this.location.server.emit('remove-tracking-id', {
  //     user_id: u.rider_id,
  //     order_id: u._id,
  //   });
  //   let riderAvailableDto = new RiderAvailableDto();
  //   riderAvailableDto.availability_status = 'occupied';
  //   let rider_data = await this.riderService.updateRiderAvailability(
  //     riderAvailableDto,
  //     user.id,
  //   );
  //   let data = await this.Order.aggregate([
  //     {
  //       $match: {
  //         _id: new mongoose.Types.ObjectId(riderAcceptOrderDto.parcel_id),
  //       },
  //     },
  //     {
  //       $lookup: {
  //         from: 'riders',
  //         localField: 'rider_id',
  //         foreignField: '_id',
  //         as: 'rider',
  //       },
  //     },
  //     {
  //       $lookup: {
  //         from: 'customers',
  //         localField: 'customer_id',
  //         foreignField: '_id',
  //         as: 'customer',
  //       },
  //     },
  //     {
  //       $lookup: {
  //         from: 'reviews',
  //         let: { riderId: '$rider_id' },
  //         pipeline: [
  //           {
  //             $match: {
  //               $expr: {
  //                 $and: [
  //                   { $eq: ['$rider_id', '$riderId'] },
  //                   { $eq: ['$review_to_rider', true] },
  //                   { $in: ['$type', ['RIDE', 'PARCEL']] },
  //                 ],
  //               },
  //             },
  //           },
  //           {
  //             $group: {
  //               _id: null,
  //               averageRating: { $avg: '$rating' },
  //               totalReviews: { $sum: 1 },
  //             },
  //           },
  //         ],
  //         as: 'riderReviews',
  //       },
  //     },
  //     {
  //       $unwind: {
  //         path: '$rider',
  //         preserveNullAndEmptyArrays: true, // Optional: keep parcels with no matching riders
  //       },
  //     },
  //     {
  //       $unwind: {
  //         path: '$customer',
  //         preserveNullAndEmptyArrays: true, // Optional: keep parcels with no matching riders
  //       },
  //     },
  //     {
  //       $project: {
  //         _id: 1,
  //         customer_id: 1,
  //         rider_id: 1,
  //         sender_address: 1,
  //         receiver_address: 1,
  //         billing_detail: 1,
  //         weight: 1,
  //         type: 1,
  //         order_type: 1,
  //         payment_mode: 1,
  //         status: 1,
  //         total_amount: 1,
  //         distance: 1,
  //         parcel_otp: 1,
  //         secure: 1,
  //         rider: {
  //           _id: '$rider._id',
  //           name: '$rider.name',
  //           email: '$rider.email',
  //           phone: '$rider.phone',
  //           availability_status: '$rider.availability_status',
  //           profile_pic: '$rider.profile_pic',
  //           geo_location: '$rider.current_location',
  //           vehicle_info: '$rider.vehicle_info',
  //           average_rating: '$rider.average_rating',
  //           review_count: '$rider.review_count',
  //         },
  //         customer: {
  //           _id: '$customer._id',
  //           name: '$customer.name',
  //           email: '$customer.email',
  //           phone: '$customer.phone',
  //           profile_pic: '$customer.profile_pic',
  //           geo_location: '$customer.current_location',
  //         },
  //         riderReviews: {
  //           $cond: {
  //             if: { $gt: [{ $size: '$riderReviews' }, 0] },
  //             then: {
  //               averageRating: {
  //                 $round: [
  //                   { $arrayElemAt: ['$riderReviews.averageRating', 0] },
  //                   2,
  //                 ],
  //               },
  //               totalReviews: {
  //                 $arrayElemAt: ['$riderReviews.totalReviews', 0],
  //               },
  //             },
  //             else: {
  //               averageRating: 0,
  //               totalReviews: 0,
  //             },
  //           },
  //         },
  //       },
  //     },
  //   ]);
  //   // Log the review data for debugging
  //   // console.log(
  //   //   'Rider Review Data: ',
  //   //   data.map((order) => ({
  //   //     riderId: order.rider_id,
  //   //     averageRating: order.riderReviews.averageRating,
  //   //     totalReviews: order.riderReviews.totalReviews,
  //   //   })),
  //   // );

  //   // You can also log the whole data if needed
  //   // console.log('Full Data: ', data);
  //   const data2 = await this.customerModel.findOne({
  //     _id: new mongoose.Types.ObjectId(data[0].customer_id),
  //   });
  //   // console.log({...data[0],route:"searchingRide"})

  //   const ndata = data[0];
  //   // console.log('check types', ndata.order_type);
  //   ndata.route = 'searchingRide';
  //   const message = {
  //     notification: {
  //       // title: 'Order accepted',
  //       // body: 'Your order is accepted',
  //       title:
  //         ndata.order_type === 'ride'
  //           ? 'Ride request accepted'
  //           : 'Parcel delivery request accepted',
  //       body:
  //         ndata.order_type === 'ride'
  //           ? 'Your ride request has been accepted. The ride is on the way.'
  //           : 'Your parcel delivery has been accepted. The ride is on its way.',
  //     },
  //     data: {
  //       notification_data: JSON.stringify(ndata),
  //       route: 'searchingRide',
  //     },
  //     token: data2.fcm_token,
  //     android: {
  //       priority: 'high',
  //       notification: {
  //         icon: 'ic_launcher',
  //         color: '#FF5733', // Optional, sets the color of the icon
  //       },
  //     },
  //     apns: {
  //       headers: {
  //         'apns-priority': '10',
  //       },
  //       payload: {
  //         aps: {
  //           alert: {
  //             // title: 'Order accepted',
  //             // body: 'Your order is accepted',
  //             title:
  //               ndata.order_type === 'ride'
  //                 ? 'Ride request accepted'
  //                 : 'Parcel delivery request accepted',
  //             body:
  //               ndata.order_type === 'ride'
  //                 ? 'Your ride request has been accepted. The ride is on the way.'
  //                 : 'Your parcel delivery has been accepted. The ride is on its way.',
  //           },
  //           'content-available': 1,
  //         },
  //       },
  //     },
  //   };
  //   //     console.log(message)
  //   await this.firebaseCustomer.messaging().send(message);

  //   // Haversine formula to calculate distance between two points in meters
  //   function haversine(lat1, lon1, lat2, lon2) {
  //     const R = 6371000; // Earth radius in meters
  //     const φ1 = lat1 * (Math.PI / 180);
  //     const φ2 = lat2 * (Math.PI / 180);
  //     const Δφ = (lat2 - lat1) * (Math.PI / 180);
  //     const Δλ = (lon2 - lon1) * (Math.PI / 180);

  //     const a =
  //       Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
  //       Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  //     const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  //     return R * c; // distance in meters
  //   }

  //   const parcelId = riderAcceptOrderDto.parcel_id;

  //   // Get order details
  //   const orderDetails = await this.Order.findOne({
  //     _id: new mongoose.Types.ObjectId(parcelId),
  //   });

  //   const currentLocation = orderDetails.sender_address?.geo_location ?? null;

  //   if (currentLocation) {
  //     const radiusInMeters = 10000; // 10km radius

  //     const totalRiders = await this.riderModel.countDocuments({
  //       is_online: true,
  //       availability_status: 'available',
  //       is_deleted: false,
  //       fcm_token: { $ne: null }, // Ensure the rider has a valid FCM token
  //       'current_location.lat': { $ne: null },
  //       'current_location.lng': { $ne: null },
  //     });

  //     console.log(
  //       `Total number of available and online riders: ${totalRiders}`,
  //     );

  //     const riders = await this.riderModel.find({
  //       is_online: true,
  //       availability_status: 'available',
  //       is_deleted: false,
  //       fcm_token: { $ne: null }, // Ensure the rider has a valid FCM token
  //       'current_location.lat': { $ne: null },
  //       'current_location.lng': { $ne: null },
  //     });

  //     const nearbyRiders = riders.filter((rider) => {
  //       const distance = haversine(
  //         currentLocation.lat,
  //         currentLocation.lng,
  //         rider.current_location.lat,
  //         rider.current_location.lng,
  //       );
  //       return distance <= radiusInMeters;
  //     });

  //     console.log(
  //       `Number of nearby riders within ${radiusInMeters} meters: ${nearbyRiders.length}`,
  //     );
  //     for (let rider of nearbyRiders) {
  //       if (rider._id.toString() !== rinfo.id.toString()) {
  //         const title =
  //           orderDetails.order_type === 'parcel'
  //             ? 'Parcel order accepted'
  //             : 'Ride accepted';
  //         const body =
  //           orderDetails.order_type === 'parcel'
  //             ? 'This parcel order has been accepted by another rider.'
  //             : 'This ride request has been accepted by another rider.';

  //         // ✅ Add log before sending notification
  //         console.log(
  //           `Sending notification to Rider ID: ${rider._id}, Name: ${rider.name || 'N/A'}, Token: ${rider.fcm_token}`,
  //         );
  //         const message = {
  //           notification: { title, body },
  //           token: rider.fcm_token,
  //           data: {
  //             notification_data: JSON.stringify(data),
  //             route: 'homeRefresh',
  //           },
  //           android: { priority: 'high' },
  //           apns: {
  //             headers: { 'apns-priority': '10' },
  //             payload: {
  //               aps: {
  //                 alert: { title, body },
  //                 'content-available': 1,
  //               },
  //             },
  //           },
  //         };

  //         try {
  //           // Send the notification
  //           await this.firebaseRider.messaging().send(message);
  //           console.log(`🔔 Notification sent to rider ${rider._id}`);
  //         } catch (err) {
  //           console.error(
  //             `Failed to notify rider ${rider._id}:`,
  //             err.message || err,
  //           );
  //           if (err.code === 'messaging/registration-token-not-registered') {
  //             await this.riderModel.findByIdAndUpdate(rider._id, {
  //               $unset: { fcm_token: '' },
  //             });
  //             console.log(
  //               `🧹 Removed invalid FCM token for rider ${rider._id}`,
  //             );
  //           }
  //         }
  //       }
  //     }
  //   }

  //   return data ? data[0] : u;
  // }

  async riderAcceptOrder(riderAcceptOrderDto, user) {
    try {
      const parcelId = new mongoose.Types.ObjectId(
        riderAcceptOrderDto.parcel_id,
      );
      const riderId = new mongoose.Types.ObjectId(user.id);
      console.log('Step 1: Parsed parcel and rider IDs');

      const rinfo = await this.riderService.getLoggedInRiderInfo(user.id);
      console.log('Step 2: Fetched rider info:', rinfo);

      const canAcceptViaWallet = await this.walletService.canAcceptRide(
        user.id,
        user,
      );
      if (!canAcceptViaWallet) {
        console.log('Step 3: Wallet balance insufficient');
        throw new BadRequestException({
          statusCode: 400,
          status: 'error',
          message: 'Insufficient balance. Please recharge your wallet.',
        });
      }
      console.log('Step 3: Wallet balance check passed');

      if (rinfo.availability_status !== 'available' || !rinfo.is_online) {
        console.log('Step 4: Rider unavailable');
        return 'UNAVAILABLE';
      }
      console.log('Step 4: Rider availability confirmed');

      const updatedOrder = await this.Order.findOneAndUpdate(
        {
          _id: parcelId,
          status: { $in: ['find-rider', 'pending'] },
        },
        {
          $set: {
            rider_id: riderId,
            status: 'accepted',
          },
        },
        { new: true },
      );

      if (!updatedOrder) {
        console.log('Step 5: Order already accepted by another rider');
        return 'ALREADY_ACCEPTED';
      }
      console.log('Step 5: Order accepted by this rider:', updatedOrder._id);

      this.location.server.emit('remove-tracking-id', {
        user_id: updatedOrder.rider_id,
        order_id: updatedOrder._id,
      });
      console.log('Step 6: Emitted remove-tracking-id event');

      await this.riderService.updateRiderAvailability(
        { availability_status: 'occupied' },
        user.id,
      );
      console.log('Step 7: Rider marked as occupied');

      const data = await this.Order.aggregate([
        { $match: { _id: parcelId } },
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
          $lookup: {
            from: 'reviews',
            let: { riderId: '$rider_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$rider_id', '$$riderId'] },
                      { $eq: ['$review_to_rider', true] },
                      { $in: ['$type', ['RIDE', 'PARCEL']] },
                    ],
                  },
                },
              },
              {
                $group: {
                  _id: null,
                  averageRating: { $avg: '$rating' },
                  totalReviews: { $sum: 1 },
                },
              },
            ],
            as: 'riderReviews',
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
            riderReviews: {
              $cond: {
                if: { $gt: [{ $size: '$riderReviews' }, 0] },
                then: {
                  averageRating: {
                    $round: [
                      { $arrayElemAt: ['$riderReviews.averageRating', 0] },
                      2,
                    ],
                  },
                  totalReviews: {
                    $arrayElemAt: ['$riderReviews.totalReviews', 0],
                  },
                },
                else: { averageRating: 0, totalReviews: 0 },
              },
            },
          },
        },
      ]);

      if (!data || !data[0]) {
        console.error('Step 8: Aggregation failed or empty data');
        throw new InternalServerErrorException({
          statusCode: 500,
          status: 'error',
          message: 'Something went wrong while processing the order.',
        });
      }
      console.log('Step 8: Aggregated data ready');

      const customer = await this.customerModel.findById(data[0].customer_id);
      const ndata = data[0];
      ndata.route = 'searchingRide';
      console.log('Step 9: Fetched customer info for FCM');

      if (customer.fcm_token) {
        const fcmMessage = {
          notification: {
            title:
              ndata.order_type === 'ride'
                ? 'Ride request accepted'
                : 'Parcel delivery request accepted',
            body:
              ndata.order_type === 'ride'
                ? 'Your ride request has been accepted. The ride is on the way.'
                : 'Your parcel delivery has been accepted. The ride is on its way.',
          },
          data: {
            notification_data: JSON.stringify(ndata),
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
              aps: {
                alert: {
                  title:
                    ndata.order_type === 'ride'
                      ? 'Ride request accepted'
                      : 'Parcel delivery request accepted',
                  body:
                    ndata.order_type === 'ride'
                      ? 'Your ride request has been accepted. The ride is on the way.'
                      : 'Your parcel delivery has been accepted. The ride is on its way.',
                },
                'content-available': 1,
              },
            },
          },
        };

        await this.firebaseCustomer.messaging().send(fcmMessage);
        console.log('Step 10: FCM sent to customer');
      } else {
        console.warn(
          `Customer ${customer._id} has no FCM token. Skipping FCM.`,
        );
      }

      const currentLocation = updatedOrder.sender_address?.geo_location;
      if (currentLocation) {
        console.log('Step 11: Notifying nearby riders...');
        const radius = 10000;

        const riders = await this.riderModel.find({
          is_online: true,
          availability_status: 'available',
          is_deleted: false,
          fcm_token: { $ne: null },
          'current_location.lat': { $ne: null },
          'current_location.lng': { $ne: null },
        });

        const haversine = (lat1, lon1, lat2, lon2) => {
          const R = 6371000;
          const toRad = (deg) => (deg * Math.PI) / 180;
          const dLat = toRad(lat2 - lat1);
          const dLon = toRad(lon2 - lon1);
          const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat1)) *
              Math.cos(toRad(lat2)) *
              Math.sin(dLon / 2) ** 2;
          return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        };

        for (let rider of riders) {
          const distance = haversine(
            currentLocation.lat,
            currentLocation.lng,
            rider.current_location.lat,
            rider.current_location.lng,
          );

          if (
            distance <= radius &&
            rider._id.toString() !== rinfo.id.toString()
          ) {
            if (rider.fcm_token) {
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
                android: { priority: 'high' },
                apns: {
                  headers: { 'apns-priority': '10' },
                  payload: {
                    aps: {
                      alert: {
                        title:
                          updatedOrder.order_type === 'parcel'
                            ? 'Parcel order accepted'
                            : 'Ride accepted',
                        body:
                          updatedOrder.order_type === 'parcel'
                            ? 'This parcel order has been accepted by another rider.'
                            : 'This ride request has been accepted by another rider.',
                      },
                      'content-available': 1,
                    },
                  },
                },
              };

              try {
                await this.firebaseRider.messaging().send(message);
                console.log(`Step 12: FCM sent to nearby rider ${rider._id}`);
              } catch (err) {
                console.error(
                  `Notification error for rider ${rider._id}: ${err.message}`,
                );
                if (
                  err.code === 'messaging/registration-token-not-registered'
                ) {
                  await this.riderModel.findByIdAndUpdate(rider._id, {
                    $unset: { fcm_token: '' },
                  });
                }
              }
            } else {
              console.warn(
                `Rider ${rider._id} has no FCM token. Skipping FCM.`,
              );
            }
          }
        }
      }

      console.log('Step 13: Rider accepted order successfully');
      return ndata;
    } catch (error) {
      console.error('Error in riderAcceptOrder:', error.message);
      throw new InternalServerErrorException({
        statusCode: 500,
        status: 'error',
        message:
          error.message || 'An error occurred while accepting the order.',
      });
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
        console.log(
          '🔄 Attempting to update parcel order:',
          updateParcelOrderDto.parcel_id,
        );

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
          fcm_token: { $ne: null },
          'current_location.lat': { $ne: null },
          'current_location.lng': { $ne: null },
        });

        console.log(`🧍‍♂️ Total online/available riders: ${totalRiders}`);

        const riders = await this.riderModel.find({
          is_online: true,
          availability_status: 'available',
          is_deleted: false,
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

        console.log(
          `📍 Nearby riders within ${radiusInMeters}m: ${nearbyRiders.length}`,
        );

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
            fcm_token: { $ne: null }, // Ensure the rider has a valid FCM token
            'current_location.lat': { $ne: null }, // Ensure the rider has a valid latitude
            'current_location.lng': { $ne: null }, // Ensure the rider has a valid longitude
          });

          console.log(
            `Total number of available and online riders: ${totalRiders}`,
          );

          // Fetch all riders who are online and available (no geospatial filter yet)
          const riders = await this.riderModel.find({
            is_online: true, // Only online riders
            availability_status: 'available', // Only available riders
            is_deleted: false, // Exclude deleted riders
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

          console.log(
            `Number of nearby riders within ${radiusInMeters} meters: ${nearbyRiders.length}`,
          );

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
              console.log(
                `Sending notification to Rider ID: ${rider._id}, Name: ${rider.name || 'N/A'}, Token: ${rider.fcm_token}`,
              );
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
                console.log(`Notification sent to rider ${rider._id}`);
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
    console.log('Order Status:', updateParcelOrderDto.status);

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
      console.log('✅ Rider marked as available');

      // ✅ Fetch the completed order
      const order = await this.Order.findOne({
        _id: new mongoose.Types.ObjectId(updateParcelOrderDto.parcel_id),
      }).lean();
      if (!order) {
        throw new HttpException('Order not found', HttpStatus.NOT_FOUND);
      }
      console.log('✅ Parcel order fetched:', order);

      const billingDetail = order.billing_detail;
      const platformFee = billingDetail.platform_fee || 0;
      const deliveryFee = billingDetail.delivery_fee || 0;
      const gstFee = billingDetail.gst_fee || 0;
      const deductionAmount = deliveryFee + platformFee + gstFee;
      const totalAmount = order.total_amount || 0;
      const riderId = order.rider_id;

      // ✅ Generate unique payment ID
      const generatePaymentId = () => {
        return 'pay_' + randomBytes(10).toString('hex').substring(0, 14);
      };
      const paymentId = generatePaymentId();
      console.log('✅ Generated payment ID:', paymentId);

      const walletUpdateBody: UpdateWalletDto = {
        created_by: user.id,
        user_type: 'rider',
        amount: deductionAmount,
        type: 'debit',
        status: 'completed',
        reason: 'deducted deliveryFee, platform_fee and gst',
        currency: 'INR',
        payment_id: paymentId,
      };
      console.log('💰 Wallet deduction payload:', walletUpdateBody);

      // ✅ Count rider's completed/rejected orders
      const totalOrders = await this.Order.countDocuments({
        rider_id: user.id,
        status: { $in: ['completed', 'rejected'] },
      });
      console.log('📦 Rider order count:', totalOrders);

      const skipWalletDeduction = totalOrders < 3;

      const checkSufficientBalance = await this.walletModel.findOne({
        created_by: riderId,
      });
      console.log('💰 Rider wallet found:', checkSufficientBalance);

      if (!skipWalletDeduction) {
        if (
          !checkSufficientBalance ||
          checkSufficientBalance.balance < deductionAmount
        ) {
          throw new HttpException(
            'Insufficient balance in rider wallet',
            HttpStatus.BAD_REQUEST,
          );
        }

        const existingTxn = await this.walletModel.findOne({
          payment_id: walletUpdateBody.payment_id,
          type: 'debit',
          user_type: 'rider',
          created_by: user.id,
        });

        if (!existingTxn) {
          await this.walletService.updateBalance(walletUpdateBody, user);
          console.log('✅ Rider wallet debited');
        } else {
          console.warn('⚠️ Duplicate wallet deduction prevented');
        }
      } else {
        console.log('🟡 Wallet deduction skipped for early rider');
      }

      const riderNetEarnings = skipWalletDeduction
        ? totalAmount
        : totalAmount - deductionAmount;

      const AddTotalEarningBody: UpdateWalletDto = {
        created_by: user.id,
        user_type: 'rider',
        amount: riderNetEarnings,
        type: 'credit-earning',
        status: 'completed',
        reason: 'added to total earning',
        currency: 'INR',
        payment_id: generatePaymentId(), // NEW unique ID
      };

      const parcel_id = new mongoose.Types.ObjectId(
        updateParcelOrderDto.parcel_id,
      );

      function generateRazorpayOrderId(): string {
        const randomString = Math.random().toString(36).substring(2, 18);
        return `order_${randomString}`;
      }

      const PaymentOrder = new this.paymentOrderModel({
        order_id: generateRazorpayOrderId(),
        razorpay_payment_id: '',
        amount: totalAmount,
        currency: 'INR',
        receipt: `order_${Date.now()}`,
        status: 'pending',
      });
      await PaymentOrder.save();
      console.log('✅ Payment order created');

      const payment = new this.paymentModel({
        order_id: PaymentOrder.order_id,
        razorpay_payment_id: generatePaymentId(),
        amount: PaymentOrder.amount,
        currency: 'INR',
        status: 'completed',
      });
      await payment.save();
      console.log('✅ Internal payment record saved');

      const paymentOrder = await this.paymentOrderModel.findOne({
        order_id: payment.order_id,
      });

      if (!paymentOrder) {
        throw new BadRequestException('Payment record not found');
      }

      paymentOrder.razorpay_payment_id = payment.razorpay_payment_id;
      paymentOrder.status = 'completed';
      await paymentOrder.save();
      console.log('✅ Razorpay order marked completed');

      await this.walletService.updateBalance(AddTotalEarningBody, {
        ...user,
        parcel_id: parcel_id,
        payment_id: payment.razorpay_payment_id,
      });
      console.log('✅ Rider earnings credited to wallet');

      let data: any = await this.Order.findOneAndUpdate(
        { _id: parcel_id },
        { status: 'completed' },
        { new: true },
      );
      console.log('✅ Order status updated to completed');

      this.location.server.emit('remove-tracking-id', {
        user_id: data.rider_id,
        order_id: data._id,
      });

      const customer = await this.customerModel.findOne({
        _id: new mongoose.Types.ObjectId(data.customer_id),
      });

      data.vehicle_info = rider_data.vehicle_info;

      console.log('📦 Order Notification Payload:', {
        status: data.status,
        order_type: data.order_type,
      });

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
        console.log(`✅ Notification sent to customer ${customer._id}`);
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
  //old-code
  // async findRiderInRange(findRiderDto: FindRiderDto) {
  //   // console.log("findRiderInRange : HITT")
  //   let riders = await this.riderService.allRidersWithoutPagination();
  //   // console.log("riders :",riders);
  //   let order = await this.Order.findOneAndUpdate(
  //     { _id: new mongoose.Types.ObjectId(findRiderDto.parcel_id) },
  //     {
  //       $set: {
  //         payment_mode: findRiderDto.payment_mode,
  //         total_amount: findRiderDto.total_amount,
  //       },
  //     },
  //     { new: true },
  //   );
  //   console.log("Order :",order);
  //   const output = await Promise.all(
  //     riders.map(async (data) => {
  //       let dst = this.haversineDistance(
  //         findRiderDto.geo_location.lat,
  //         findRiderDto.geo_location.lng,
  //         data?.current_location?.lat ? data.current_location.lat : '0',
  //         data?.current_location?.lng ? data.current_location.lng : '0',
  //       );
  //       if (dst <= 5 && dst != null) {
  //         return {
  //           rider_id: data._id,
  //           geo_location: data.current_location
  //             ? data.current_location
  //             : { lat: null, lng: null },
  //           total_amount: order.total_amount,
  //         };
  //       }
  //     }),
  //   );
  //   console.log("Output :",output);
  //   const filteredResult = output.filter((data) => {
  //     if (data) {
  //       return data;
  //     }
  //   });
  //   return filteredResult;
  // }
  //new-code
  // async findRiderInRange(findRiderDto: FindRiderDto) {
  //   const riders = await this.riderService.allRidersWithoutPagination();

  //   const order = await this.Order.findOneAndUpdate(
  //     { _id: new mongoose.Types.ObjectId(findRiderDto.parcel_id) },
  //     {
  //       $set: {
  //         payment_mode: findRiderDto.payment_mode,
  //         total_amount: findRiderDto.total_amount,
  //       },
  //     },
  //     { new: true },
  //   );

  //   let searchRadius = 5;
  //   let searchDuration = 20000;
  //   let foundRiders = [];

  //   const startTime = Date.now();
  //   while (Date.now() - startTime < searchDuration) {
  //     foundRiders = await this.findRidersWithinRadius(
  //       riders,
  //       findRiderDto,
  //       searchRadius,
  //       order.total_amount,
  //     );
  //     if (foundRiders.length > 0) break;
  //     await this.delay(2000);
  //   }

  //   if (foundRiders.length === 0) {
  //     searchRadius = 10;
  //     foundRiders = await this.findRidersWithinRadius(
  //       riders,
  //       findRiderDto,
  //       searchRadius,
  //       order.total_amount,
  //     );
  //   }

  //   // Emit using LocationGateway

  //   //  console.log('Found riders:', foundRiders); // Log the list of found riders

  //   if (foundRiders.length > 0) {
  //     const rider = foundRiders[0];
  //     // Get location of the first rider
  //     const userLat = parseFloat(rider?.geo_location?.lat) || 0;
  //     const userLon = parseFloat(rider?.geo_location?.lng) || 0;
  //     const userId = rider?.rider_id || 'default_user_id';

  //     console.log('Sending data to handleFindNearbyRiders:', {
  //       userLat,
  //       userLon,
  //       userId,
  //     });

  //     // Call the handler with the rider data
  //     // this.locationGateway.handleFindNearbyRiders({
  //     //   userLat,
  //     //   userLon,
  //     //   userId,
  //     // });
  //     this.locationGateway.emitNearbyRiders(
  //       userId,
  //       userLat,
  //       userLon,
  //       foundRiders,
  //     );
  //   } else {
  //     // Handle case where no riders found
  //     // this.locationGateway.handleFindNearbyRiders({
  //     //   userLat: 0,
  //     //   userLon: 0,
  //     //   userId: 'no_riders',
  //     // });
  //     this.locationGateway.emitNearbyRiders('no_riders', 0, 0, []);
  //   }

  //   return foundRiders;
  // }

  async findRiderInRange(findRiderDto: FindRiderDto) {
    const riders = await this.riderService.allRidersWithoutPagination();

    const order = await this.Order.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(findRiderDto.parcel_id) },
      {
        $set: {
          payment_mode: findRiderDto.payment_mode,
          total_amount: findRiderDto.total_amount,
          createdAt: new Date(), // ⚠️ Dangerous in prod
          updatedAt: new Date(),
        },
      },
      { new: true },
    );

    if (!order) {
      throw new Error('Order not found');
    }

    let searchRadius = 5; // in KM
    let searchDuration = 20000; // 20 seconds
    let foundRiders = [];
    const startTime = Date.now();

    while (Date.now() - startTime < searchDuration) {
      foundRiders = await this.findRidersWithinRadius(
        riders,
        findRiderDto,
        searchRadius,
        order.total_amount,
      );
      if (foundRiders.length > 0) break;
      await this.delay(2000); // wait before expanding
    }

    if (foundRiders.length === 0) {
      searchRadius = 10;
      foundRiders = await this.findRidersWithinRadius(
        riders,
        findRiderDto,
        searchRadius,
        order.total_amount,
      );
    }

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

    // 🔽 Shivendra’s logic – rider FCM notifications
    const orderData = await this.Order.findById(findRiderDto.parcel_id);

    if (!orderData) {
      throw new Error('Order not found or not eligible for update');
    }

    const senderLocation = orderData.sender_address?.geo_location;
    if (!senderLocation) {
      console.log(
        '⚠️ No sender location available, skipping rider notifications.',
      );
      return foundRiders;
    }

    // Haversine formula to calculate distance between coordinates (in meters)
    function haversine(
      lat1: number,
      lon1: number,
      lat2: number,
      lon2: number,
    ): number {
      const R = 6371000; // Earth radius in meters
      const toRad = (val: number) => (val * Math.PI) / 180;
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    const onlineRiders = await this.riderModel.find({
      is_online: true,
      availability_status: 'available',
      is_deleted: false,
      fcm_token: { $ne: null },
      'current_location.lat': { $ne: null },
      'current_location.lng': { $ne: null },
    });

    const radiusInMeters = 1000;
    const nearbyRiders = onlineRiders.filter((rider) => {
      const riderLat = Number(rider.current_location.lat);
      const riderLng = Number(rider.current_location.lng);
      const senderLat = Number(senderLocation.lat);
      const senderLng = Number(senderLocation.lng);

      if (
        isNaN(riderLat) ||
        isNaN(riderLng) ||
        isNaN(senderLat) ||
        isNaN(senderLng)
      )
        return false;

      const distance = haversine(senderLat, senderLng, riderLat, riderLng);
      return distance <= radiusInMeters;
    });

    function getNotificationContent(orderType: string) {
      switch (orderType) {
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
    }

    const { title, body } = getNotificationContent(orderData.order_type);
    const getorderData = await this.Order.findById(
      findRiderDto.parcel_id,
    ).lean();
    for (const rider of nearbyRiders) {
      const message = {
        notification: { title, body },
        token: rider.fcm_token,
        data: {
          notification_data: JSON.stringify(getorderData),
          route: 'homeRefresh',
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
        //   console.log('📤 Sending FCM to customer (picked):', message);
        await this.firebaseRider.messaging().send(message);
        //  console.log(`✅ Notification sent to rider ${rider._id}`);
      } catch (err: any) {
        //  console.error(`❌ Error for rider ${rider._id}:`, err.message);
        if (err.code === 'messaging/registration-token-not-registered') {
          await this.riderModel.findByIdAndUpdate(rider._id, {
            $unset: { fcm_token: '' },
          });
          // console.log(`🧹 Removed invalid FCM token for rider ${rider._id}`);
        }
      }
    }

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
  //   // old code
  //   // if (matchOtpDto.type == 'sender_otp') {
  //   //   let data = await this.Order.findOne({
  //   //     _id: new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
  //   //     rider_id: new mongoose.Types.ObjectId(user_id),
  //   //     'parcel_otp.sender_otp': matchOtpDto.otp,
  //   //   });
  //   //   if (!data) {
  //   //     return 'NOT_MATCHED';
  //   //   } else {
  //   //     let data = await this.Order.findOneAndUpdate(
  //   //       {
  //   //         _id: new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
  //   //         rider_id: new mongoose.Types.ObjectId(user_id),
  //   //       },
  //   //       {
  //   //         $set: { status: 'picked', tracking_id: uuidv4() },
  //   //       },
  //   //       {
  //   //         new: true,
  //   //       },
  //   //     ).select('-rejected_by_riders -parcel_otp');
  //   //     let data2 = await this.customerModel.findOne({
  //   //       _id: new mongoose.Types.ObjectId(data.customer_id.toString()),
  //   //     });
  //   //     let r = await this.riderModel.findOne({
  //   //       _id: new mongoose.Types.ObjectId(data.rider_id.toString()),
  //   //     });

  //   //     let ndata: any = data;
  //   //     ndata.route = 'picked';
  //   //     ndata.vehicle_info = r.vehicle_info;
  //   //     var message = {
  //   //       notification: {
  //   //         title: 'Order picked',
  //   //         body: 'Your order picked by rider',
  //   //       },
  //   //       token: data2.fcm_token,
  //   //       data: { notification_data: JSON.stringify(ndata), route: 'picked' },
  //   //       android: {
  //   //         priority: 'high',
  //   //       },
  //   //       apns: {
  //   //         headers: {
  //   //           'apns-priority': '10',
  //   //         },
  //   //         payload: {
  //   //           aps: {
  //   //             alert: {
  //   //               title: 'Order picked',
  //   //               body: 'Your order picked by rider',
  //   //             },
  //   //             'content-available': 1,
  //   //           },
  //   //         },
  //   //       },
  //   //     };
  //   //     await this.firebaseCustomer.messaging().send(message);

  //   //     return data;
  //   //   }
  //   // }

  //   // new code
  //   if (matchOtpDto.type == 'sender_otp') {
  //     let data = await this.Order.findOne({
  //       _id: new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
  //       rider_id: new mongoose.Types.ObjectId(user_id),
  //       'parcel_otp.sender_otp': matchOtpDto.otp,
  //     });

  //     //  console.log('🔍 OTP Match Query Result:', data);
  //     if (!data) {
  //       return 'NOT_MATCHED';
  //     } else {
  //       // Update order status and return the updated document
  //       let updatedOrder = await this.Order.findOneAndUpdate(
  //         {
  //           _id: new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
  //           rider_id: new mongoose.Types.ObjectId(user_id),
  //         },
  //         {
  //           $set: {
  //             status: 'picked',
  //             tracking_id: Math.random()
  //               .toString(36)
  //               .substring(2, 8)
  //               .toUpperCase(),
  //           },
  //           // $set: { status: 'picked', tracking_id: uuidv4() },
  //         },
  //         {
  //           new: true, // Return the updated document
  //         },
  //       ).select('-rejected_by_riders -parcel_otp');

  //       // Fetch customer details
  //       let customer = await this.customerModel.findOne({
  //         _id: new mongoose.Types.ObjectId(updatedOrder.customer_id.toString()),
  //       });

  //       // Fetch rider details
  //       let rider = await this.riderModel.findOne({
  //         _id: new mongoose.Types.ObjectId(updatedOrder.rider_id.toString()),
  //       });

  //       // Append additional data
  //       let ndata: any = updatedOrder.toObject();
  //       ndata.route = 'picked';
  //       ndata.rider = {
  //         _id: rider._id,
  //         name: rider.name,
  //         email: rider.email,
  //         phone: rider.phone,
  //         availability_status: rider.availability_status,
  //         profile_pic: rider.profile_pic,
  //         geo_location: rider.current_location,
  //         vehicle_info: rider.vehicle_info,
  //       };

  //       // 🧾 Console log for debug
  //       // console.log('📦 Order Notification Payload:', {
  //       //   status: data.status,
  //       //   order_type: data.order_type,
  //       // });

  //       // Determine title and message based on order_type
  //       let notificationTitle = '';
  //       let notificationBody = '';

  //       if (data.order_type === 'ride') {
  //         notificationTitle = 'Ride Picked';
  //         notificationBody = 'Your ride has been picked by the rider.';
  //       } else if (data.order_type === 'parcel') {
  //         if (data.secure === false) {
  //           notificationTitle = 'Parcel Picked';
  //           notificationBody = 'Your parcel has been picked by the rider.';
  //         } else {
  //           notificationTitle = 'Parcel Delivered';
  //           notificationBody = 'Your parcel has been delivered by the rider.';
  //         }
  //       } else {
  //         notificationTitle = 'Order Picked';
  //         notificationBody = 'Your order has been picked by the rider.';
  //       }

  //       // Prepare push notification
  //       var message = {
  //         notification: {
  //           // title: 'Order picked',
  //           // body: 'Your order picked by rider',
  //           title: notificationTitle,
  //           body: notificationBody,
  //         },
  //         token: customer.fcm_token,
  //         data: { notification_data: JSON.stringify(ndata), route: 'picked' },
  //         android: {
  //           priority: 'high',
  //         },
  //         apns: {
  //           headers: {
  //             'apns-priority': '10',
  //           },
  //           payload: {
  //             aps: {
  //               alert: {
  //                 // title: 'Order picked',
  //                 // body: 'Your order picked by rider',
  //                 title: notificationTitle,
  //                 body: notificationBody,
  //               },
  //               'content-available': 1,
  //             },
  //           },
  //         },
  //       };

  //       await this.firebaseCustomer.messaging().send(message);
  //       return ndata;
  //     }
  //   }

  //   if (matchOtpDto.type == 'receiver_otp') {
  //     let out = await this.Order.findOne({
  //       _id: new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
  //       rider_id: new mongoose.Types.ObjectId(user_id),
  //       'parcel_otp.receiver_otp': matchOtpDto.otp,
  //     });
  //     if (!out) {
  //       return 'NOT_MATCHED';
  //     } else {
  //       let u = await this.Order.findOneAndUpdate(
  //         {
  //           _id: new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
  //           rider_id: new mongoose.Types.ObjectId(user_id),
  //         },
  //         {
  //           $set: { status: 'delivered' },
  //         },
  //         {
  //           new: true,
  //         },
  //       ).select('-rejected_by_riders -parcel_otp');
  //       let riderAvailableDto = new RiderAvailableDto();
  //       riderAvailableDto.availability_status = 'available';
  //       let rider_data = await this.riderService.updateRiderAvailability(
  //         riderAvailableDto,
  //         user_id,
  //       );
  //       let data2 = await this.customerModel.findOne({
  //         _id: new mongoose.Types.ObjectId(u.customer_id.toString()),
  //       });
  //       let ndata: any = u;
  //       ndata.route = 'dropped';
  //       ndata.vehicle_info = rider_data.vehicle_info;
  //       let message = {
  //         notification: {
  //           title: 'Order delivered',
  //           body: 'Your order is delivered',
  //         },
  //         token: data2.fcm_token,
  //         data: { notification_data: JSON.stringify(ndata), route: 'dropped' },
  //         android: {
  //           priority: 'high',
  //         },
  //         apns: {
  //           headers: {
  //             'apns-priority': '10',
  //           },
  //           payload: {
  //             aps: {
  //               alert: {
  //                 title: 'Order delivered',
  //                 body: 'Your order is delivered',
  //               },
  //               'content-available': 1,
  //             },
  //           },
  //         },
  //       };
  //       await this.firebaseCustomer.messaging().send(message);
  //       return u;
  //     }

  //     //  else{
  //     //   let u= await  this.Order.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
  //     //   "rider_id":new mongoose.Types.ObjectId(user_id)},
  //     //  {
  //     //    $set:{"status":"delivered"}
  //     //  },{
  //     //   new:true
  //     //  }).select('-rejected_by_riders -parcel_otp')
  //     //  let riderAvailableDto=new RiderAvailableDto();
  //     //  riderAvailableDto.availability_status='available'
  //     //  let rider_data=await this.riderService.updateRiderAvailability(riderAvailableDto,user_id);
  //     //   return rider_data
  //     // }
  //   }
  //   return 'WRONG';
  // }

  async matchOtp(user_id: any, matchOtpDto: any) {
    const parcelId = new mongoose.Types.ObjectId(matchOtpDto.parcel_id);
    const riderId = new mongoose.Types.ObjectId(user_id);

    // Normalize OTP to string trimmed
    const otpValue = matchOtpDto.otp.toString().trim();

    // console.log('🔍 Matching OTP for type:', matchOtpDto.type);
    // console.log('🔍 Parsed parcelId:', parcelId);
    // console.log('🔍 Parsed riderId:', riderId);
    // console.log('🔍 Provided OTP:', otpValue);

    // First, fetch order by parcelId and riderId to check stored data and OTP type
    const orderDoc = await this.Order.findOne({
      _id: parcelId,
      rider_id: riderId,
    });
    if (!orderDoc) {
      console.log('❌ No order found with given parcelId and riderId');
      return 'NOT_MATCHED';
    }

    console.log('📄 Order document found:', JSON.stringify(orderDoc, null, 2));

    // Extract stored OTP from document
    let storedOtp = null;
    if (matchOtpDto.type === 'sender_otp') {
      storedOtp = orderDoc.parcel_otp?.sender_otp;
    } else if (matchOtpDto.type === 'receiver_otp') {
      storedOtp = orderDoc.parcel_otp?.receiver_otp;
    } else {
      console.log('⚠️ Invalid OTP type provided:', matchOtpDto.type);
      return 'WRONG';
    }

    console.log(`🔍 Stored OTP for ${matchOtpDto.type}:`, storedOtp);

    // Convert stored OTP to string and trim (just in case)
    const storedOtpStr = storedOtp ? storedOtp.toString().trim() : null;

    // Check if OTP matches
    if (storedOtpStr !== otpValue) {
      console.log('❌ OTP did not match.');
      return 'NOT_MATCHED';
    }

    // Proceed with updating order based on OTP type
    if (matchOtpDto.type === 'sender_otp') {
      const updatedOrder = await this.Order.findOneAndUpdate(
        { _id: parcelId, rider_id: riderId },
        {
          $set: {
            status: 'picked',
            tracking_id: Math.random()
              .toString(36)
              .substring(2, 8)
              .toUpperCase(),
          },
        },
        { new: true },
      ).select('-rejected_by_riders -parcel_otp');

      console.log('✅ Order updated to picked:', updatedOrder);

      const customer = await this.customerModel.findOne({
        _id: new mongoose.Types.ObjectId(updatedOrder.customer_id.toString()),
      });

      const rider = await this.riderModel.findOne({
        _id: new mongoose.Types.ObjectId(updatedOrder.rider_id.toString()),
      });

      const ndata: any = updatedOrder.toObject();
      ndata.route = 'picked';
      ndata.rider = {
        _id: rider._id,
        name: rider.name,
        email: rider.email,
        phone: rider.phone,
        availability_status: rider.availability_status,
        profile_pic: rider.profile_pic,
        geo_location: rider.current_location,
        vehicle_info: rider.vehicle_info,
      };

      let notificationTitle = '';
      let notificationBody = '';

      if (orderDoc.order_type === 'ride') {
        notificationTitle = 'Ride Picked';
        notificationBody = 'Your ride has been picked by the rider.';
      } else if (orderDoc.order_type === 'parcel') {
        notificationTitle = orderDoc.secure
          ? 'Parcel Delivered'
          : 'Parcel Picked';
        notificationBody = orderDoc.secure
          ? 'Your parcel has been delivered by the rider.'
          : 'Your parcel has been picked by the rider.';
      } else {
        notificationTitle = 'Order Picked';
        notificationBody = 'Your order has been picked by the rider.';
      }

      const message = {
        notification: { title: notificationTitle, body: notificationBody },
        token: customer.fcm_token,
        data: {
          notification_data: JSON.stringify(ndata),
          route: 'picked',
        },
        android: { priority: 'high' },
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

      // console.log('📤 Sending FCM to customer (picked):', message);
      // await this.firebaseCustomer.messaging().send(message);
      try {
        await this.firebaseCustomer.messaging().send(message);
        console.log(`✅ Notification sent to customer ${customer._id}`);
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

      return ndata;
    }

    if (matchOtpDto.type === 'receiver_otp') {
      const updatedOrder = await this.Order.findOneAndUpdate(
        { _id: parcelId, rider_id: riderId },
        { $set: { status: 'delivered' } },
        { new: true },
      ).select('-rejected_by_riders -parcel_otp');

      await this.handleRiderPayoutAndDeduction(updatedOrder, { id: user_id });

      console.log('✅ Order updated to delivered:', updatedOrder);

      const riderAvailableDto = new RiderAvailableDto();
      riderAvailableDto.availability_status = 'available';
      const riderData = await this.riderService.updateRiderAvailability(
        riderAvailableDto,
        user_id,
      );

      const customer = await this.customerModel.findOne({
        _id: new mongoose.Types.ObjectId(updatedOrder.customer_id.toString()),
      });

      const ndata: any = updatedOrder.toObject();
      ndata.route = 'dropped';
      ndata.vehicle_info = riderData.vehicle_info;

      const message = {
        notification: {
          title: 'Order Delivered',
          body: 'Your order is delivered',
        },
        token: customer.fcm_token,
        data: {
          notification_data: JSON.stringify(ndata),
          route: 'dropped',
        },
        android: { priority: 'high' },
        apns: {
          headers: { 'apns-priority': '10' },
          payload: {
            aps: {
              alert: {
                title: 'Order Delivered',
                body: 'Your order is delivered',
              },
              'content-available': 1,
            },
          },
        },
      };

      // console.log('📤 Sending FCM to customer (delivered):', message);
      // await this.firebaseCustomer.messaging().send(message);
      try {
        await this.firebaseCustomer.messaging().send(message);
        console.log(`✅ Notification sent to customer ${customer._id}`);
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
      if (matchOtpDto.type === 'receiver_otp') {
        // const rider = await this.riderModel.findOne({ _id: new mongoose.Types.ObjectId(data.rider_id) });
        const rider = await this.riderModel.findOne({
          _id: new mongoose.Types.ObjectId(updatedOrder.rider_id.toString()),
        });
        return rider?.toObject() || null;
      }
      return updatedOrder;
    }

    console.log('⚠️ Invalid OTP type provided:', matchOtpDto.type);
    return 'WRONG';
  }
  /* Vicky's code start here */
  /* common function to deduct amount for rider */
  async handleRiderPayoutAndDeduction(order: any, user: any) {
    const billing = order.billing_detail || {};
    const deliveryFee = billing.delivery_fee || 0;
    const platformFee = billing.platform_fee || 0;
    const gstFee = billing.gst_fee || 0;
    const deductionAmount = deliveryFee + platformFee + gstFee;
    const totalAmount = order.total_amount || 0;
    const riderId = order.rider_id;
    const parcel_id = new mongoose.Types.ObjectId(order._id);

    const generatePaymentId = () => {
      return 'pay_' + randomBytes(10).toString('hex').substring(0, 14);
    };

    console.log('💰 Starting payment deduction and payout process');
    console.log('💰 Order details:', {
      orderId: order._id,
      totalAmount,
      deductionAmount,
      riderId: user.id,
    });

    // ✅ Count rider's completed/rejected orders
    const totalOrders = await this.Order.countDocuments({
      rider_id: user.id,
      status: { $in: ['completed', 'rejected'] },
    });
    console.log('📦 Rider order count:', totalOrders);

    const skipWalletDeduction = totalOrders < 3;

    // 1. Handle wallet deduction (if not in first 3 orders)
    if (!skipWalletDeduction) {
      const checkSufficientBalance = await this.walletModel.findOne({
        created_by: riderId,
      });
      console.log('💰 Rider wallet found:', checkSufficientBalance);

      if (
        !checkSufficientBalance ||
        checkSufficientBalance.balance < deductionAmount
      ) {
        throw new HttpException(
          'Insufficient balance in rider wallet',
          HttpStatus.BAD_REQUEST,
        );
      }

      // Check for existing deduction transaction
      const existingDebitTxn = await this.walletModel.findOne({
        'transaction_history.reason':
          'deducted deliveryFee, platform_fee and gst',
        'transaction_history.type': 'debit',
        created_by: user.id,
      });

      if (!existingDebitTxn) {
        const debitPaymentId = generatePaymentId();
        const walletDebitBody: UpdateWalletDto = {
          created_by: user.id,
          user_type: 'rider',
          amount: deductionAmount,
          type: 'debit',
          status: 'completed',
          reason: 'deducted deliveryFee, platform_fee and gst',
          currency: 'INR',
          payment_id: debitPaymentId,
        };

        // Call wallet service with proper user_details structure
        await this.walletService.updateBalance(walletDebitBody, {
          user_type: 'rider',
          id: user.id,
          payment_id: debitPaymentId,
        });
        console.log('✅ Rider wallet debited');
      } else {
        console.warn('⚠️ Duplicate wallet deduction prevented');
      }
    } else {
      console.log(
        '🟡 Wallet deduction skipped for early rider (first 3 orders)',
      );
    }

    // 2. Calculate net earnings
    const riderNetEarnings = skipWalletDeduction
      ? totalAmount
      : totalAmount - deductionAmount;

    // 3. Create payment records
    function generateRazorpayOrderId(): string {
      const randomString = Math.random().toString(36).substring(2, 18);
      return `order_${randomString}`;
    }

    const PaymentOrder = new this.paymentOrderModel({
      order_id: generateRazorpayOrderId(),
      razorpay_payment_id: '',
      amount: totalAmount,
      currency: 'INR',
      receipt: `order_${Date.now()}`,
      status: 'pending',
    });
    await PaymentOrder.save();
    console.log('✅ Payment order created');

    const earningPaymentId = generatePaymentId();
    const payment = new this.paymentModel({
      order_id: PaymentOrder.order_id,
      razorpay_payment_id: earningPaymentId,
      amount: PaymentOrder.amount,
      currency: 'INR',
      status: 'completed',
    });
    await payment.save();
    console.log('✅ Internal payment record saved');

    // Update payment order status
    const paymentOrder = await this.paymentOrderModel.findOne({
      order_id: payment.order_id,
    });

    if (!paymentOrder) {
      throw new BadRequestException('Payment record not found');
    }

    paymentOrder.razorpay_payment_id = payment.razorpay_payment_id;
    paymentOrder.status = 'completed';
    await paymentOrder.save();
    console.log('✅ Razorpay order marked completed');

    // 4. Credit rider earnings
    const AddTotalEarningBody: UpdateWalletDto = {
      created_by: user.id,
      user_type: 'rider',
      amount: riderNetEarnings,
      type: 'credit-earning',
      status: 'completed',
      reason: 'added to total earning',
      currency: 'INR',
      payment_id: earningPaymentId,
    };

    // Call wallet service with proper user_details structure for earnings
    await this.walletService.updateBalance(AddTotalEarningBody, {
      user_type: 'rider',
      id: user.id,
      parcel_id: parcel_id,
      payment_id: earningPaymentId,
    });
    console.log('✅ Rider earnings credited to wallet');

    // 5. Update order status to completed
    let data: any = await this.Order.findOneAndUpdate(
      { _id: parcel_id },
      { status: 'completed' },
      { new: true },
    );
    console.log('✅ Order status updated to completed');

    // 6. Emit socket event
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
      deductionAmount: skipWalletDeduction ? 0 : deductionAmount,
      riderNetEarnings,
      skipWalletDeduction,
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
}
