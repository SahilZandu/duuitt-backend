import {
  Injectable,
  Inject,
  BadRequestException,
  forwardRef,
  HttpException,
  HttpStatus,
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
import {
  PaymentOrder,
  PaymentOrderDocument,
} from 'src/payment/schemas/order.schema';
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
    @Inject(forwardRef(() => WalletService))
    private readonly walletService: WalletService,
    private readonly topupService: TopupService,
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
      const platform_fee = 1.5;
      const discount = 0;
      const gst = 18;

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

  findAll() {
    return `This action returns all parcel`;
  }

  async findOne(id: string, customer_id) {
    return await this.Order.findById({
      _id: new mongoose.Types.ObjectId(id),
      id: customer_id,
    });
  }

  async update(id, data, customer_id) {
    let otp1 = 1234; //generateNumericOtp(4);
    let otp2 = 1234; //generateNumericOtp(4);
    return await this.Order.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(id),
        customer_id: new mongoose.Types.ObjectId(customer_id),
      },
      {
        $set: {
          status: 'find-rider',
          payment_mode: data.payment_mode,
          parcel_otp: { sender_otp: otp1, receiver_otp: otp2 },
        },
      },
      {
        new: true,
      },
    );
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
  async ParcelsOfUser(id, type, order_type, limit: number = 10) {
    let match: { [key: string]: any } = {};
    if (type == 'customer') {
      if (order_type != 'all') {
        match.customer_id = new mongoose.Types.ObjectId(id);
        match.order_type = order_type;
      } else {
        match.customer_id = new mongoose.Types.ObjectId(id);
      }
      match.status = { $nin: ['deleted', 'pending'] };
      return await this.Order.aggregate([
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
            sender_address: 1, // Assuming you want to keep the Object
            receiver_address: 1, // Assuming you want to keep the Object
            billing_detail: 1, // Assuming you want to keep the Object
            status: 1,
            total_amount: 1,
            distance: 1,
            rating_to_rider: 1,
            rating_review: 1,
            payment_mode: 1,
            order_type: 1,
            createdAt: 1,
            rider: { $arrayElemAt: ['$rider', 0] },
            tracking_id: 1,
            order_id: 1,
          },
        },
        {
          $project: {
            _id: 1,
            rider_id: 1,
            weight: 1,
            customer_id: 1,
            sender_address: 1, // Assuming you want to keep the Object
            receiver_address: 1, // Assuming you want to keep the Object
            billing_detail: 1, // Assuming you want to keep the Object
            status: 1,
            total_amount: 1,
            distance: 1,
            rating_to_rider: 1,
            rating_review: 1,
            payment_mode: 1,
            order_type: 1,
            createdAt: 1,
            rider: {
              name: '$rider.name',
              // last_name: '$rider.last_name',
              email: '$rider.email',
              phone: '$rider.phone',
              profile_pic: '$rider.profile_pic',
              gender: '$rider.gender',
            },
            tracking_id: 1,
            order_id: 1,
          },
        },
        {
          $sort: { createdAt: -1 }
        },
        {
          $limit: limit,
        },
      ]);
    } else {
      if (order_type != 'all') {
        match.rider_id = new mongoose.Types.ObjectId(id);
        match.order_type = order_type;
        console.log(match);
      } else {
        match.rider_id = new mongoose.Types.ObjectId(id);
      }
      // await this.Order.deleteMany({});
      // console.log('All orders deleted (non-production env)');
      return await this.Order.aggregate([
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
          $lookup: {
            from: 'payments',
            localField: 'order_id',
            foreignField: 'order_id',
            as: 'payment',
          },
        },
        {
          $project: {
            _id: 1,
            rider_id: 1,
            weight: 1,
            customer_id: 1,
            sender_address: 1, // Assuming you want to keep the Object
            receiver_address: 1, // Assuming you want to keep the Object
            billing_detail: 1, // Assuming you want to keep the Object
            status: 1,
            total_amount: 1,
            distance: 1,
            rating_to_rider: 1,
            rating_review: 1,
            payment_mode: 1,
            order_type: 1,
            createdAt: 1,
            tracking_id: 1,
            order_id: 1,
            customer: { $arrayElemAt: ['$customer', 0] },
            payment: { $arrayElemAt: ['$payment', 0] },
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
            payment_mode: 1,
            order_type: 1,
            createdAt: 1,
            order_id: 1,
            payment: { $arrayElemAt: ['$payment', 0] },
            customer: {
              _id: '$customer._id',
              email: '$customer.email',
              isDeleted: '$customer.isDeleted',
              gender: '$customer.gender',
              name: '$customer.name',
              profile_pic: '$customer.profile_pic',
              phone: '$customer.phone',
            },
          },
        },
        {
          $sort: { createdAt: -1 }
        },
        { $limit: limit },
      ]);
    }
  }
  /*****Rider accepted the order **** */
  async riderAcceptOrder(riderAcceptOrderDto, user) {
    let rinfo = await this.riderService.getLoggedInRiderInfo(user.id);
    // console.log("Rinfo--- ",rider.id);

    // checking rider can accept ride or not
    const canAcceptViaWallet = await this.walletService.canAcceptRide(
      user.id,
      user,
    );
<<<<<<< HEAD
    console.log(canAcceptViaWallet, 'canAcceptViaWalletcanAcceptViaWallet');
=======

>>>>>>> 16bb54a56da59531ddd416ce98ef47579c8eccf0
    //as of client need to check topup should not work in this case right now,
    // const canAcceptViaTopup = await this.topupService.canAcceptRide(user.id);

    if (!canAcceptViaWallet) {
      throw new BadRequestException({
        statusCode: 400,
        status: 'error',
        message: 'Insufficient balance. Please recharge your wallet.',
      });
    }
    // if (!canAcceptViaTopup) {
    //   throw new BadRequestException({
    //     statusCode: 400,
    //     status: 'error',
    //     message: 'Your top-up has expired or your ride acceptance limit has been reached.',
    //   });
    // }

    console.log('rider status', rinfo);
    if (rinfo.availability_status != 'available' || rinfo.is_online == false) {
      return 'UNAVAILABLE';
    }

    let u = await this.Order.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(riderAcceptOrderDto.parcel_id),
        status: 'find-rider',
      },
      {
        $set: {
          rider_id: new mongoose.Types.ObjectId(user.id),
          status: 'accepted',
        },
      },
      {
        new: true,
      },
    );
    if (!u) {
      return 'ALREADY_ACCEPTED';
    }
    this.location.server.emit('remove-tracking-id', {
      user_id: u.rider_id,
      order_id: u._id,
    });
    let riderAvailableDto = new RiderAvailableDto();
    riderAvailableDto.availability_status = 'occupied';
    let rider_data = await this.riderService.updateRiderAvailability(
      riderAvailableDto,
      user.id,
    );
    let data = await this.Order.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(riderAcceptOrderDto.parcel_id),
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
      {
        $unwind: {
          path: '$rider',
          preserveNullAndEmptyArrays: true, // Optional: keep parcels with no matching riders
        },
      },
      {
        $unwind: {
          path: '$customer',
          preserveNullAndEmptyArrays: true, // Optional: keep parcels with no matching riders
        },
      },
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
            availability_status: '$rider.availability_status',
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
    const data2 = await this.customerModel.findOne({
      _id: new mongoose.Types.ObjectId(data[0].customer_id),
    });
    // console.log({...data[0],route:"searchingRide"})

    const ndata = data[0];
    ndata.route = 'searchingRide';
    const message = {
      notification: {
        title: 'Order accepted',
        body: 'Your order is accepted',
      },
      data: {
        notification_data: JSON.stringify(ndata),
        route: 'searchingRide',
      },
      token: data2.fcm_token,
      android: {
        priority: 'high',
        notification: {
          icon: 'ic_launcher',
          color: '#FF5733', // Optional, sets the color of the icon
        },
      },
      apns: {
        headers: {
          'apns-priority': '10',
        },
        payload: {
          aps: {
            alert: {
              title: 'Order accepted',
              body: 'Your order is accepted',
            },
            'content-available': 1,
          },
        },
      },
    };
    //     console.log(message)
    await this.firebaseCustomer.messaging().send(message);
    return data ? data[0] : u;
  }
  /*****Update Order Status by Rider and Customer********** */
  async UpdateOrderStatus(updateParcelOrderDto, user: any) {
    if (updateParcelOrderDto.status == 'rejected') {
      const data = await this.Order.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId(updateParcelOrderDto.parcel_id) },
        { $addToSet: { rejected_by_riders: user.id } },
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

    if (
      user.user_type == 'customer' &&
      updateParcelOrderDto.status == 'pending'
    ) {
      let data = await this.Order.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(updateParcelOrderDto.parcel_id),
          status: { $in: ['find-rider'] },
        },
        { status: 'pending' },
        { new: true },
      );
      return data;
    }

    if (
      user.user_type == 'customer' &&
      updateParcelOrderDto.status == 'deleted'
    ) {
      let data = await this.Order.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(updateParcelOrderDto.parcel_id),
          status: { $in: ['pending', 'find-rider'] },
        },
        { status: 'deleted' },
        { new: true },
      );
      return data;
    }

    if (
      user.user_type == 'rider' &&
      updateParcelOrderDto.status == 'completed'
    ) {
<<<<<<< HEAD
      // Mark rider as available
=======
      // 1. Mark rider as available
>>>>>>> 16bb54a56da59531ddd416ce98ef47579c8eccf0
      let riderAvailableDto = new RiderAvailableDto();
      riderAvailableDto.availability_status = 'available';
      let rider_data = await this.riderService.updateRiderAvailability(
        riderAvailableDto,
        user.id,
      );
<<<<<<< HEAD

      const order = await this.Order.findOne({
        _id: new mongoose.Types.ObjectId(updateParcelOrderDto.parcel_id),
      }).lean();
      if (!order) {
        throw new HttpException('Order not found', HttpStatus.NOT_FOUND);
      }

=======
      const order = await this.Order.findOne({
        _id: new mongoose.Types.ObjectId(updateParcelOrderDto.parcel_id),
      }).lean();
      console.log('order for update order status: ', order);
      if (!order) {
        throw new HttpException('Order not found', HttpStatus.NOT_FOUND);
      }
>>>>>>> 16bb54a56da59531ddd416ce98ef47579c8eccf0
      const billingDetail = order.billing_detail;
      const platformFee = billingDetail.platform_fee || 0;
      const deliveryFee = billingDetail.delivery_fee || 0;
      const gstFee = billingDetail.gst_fee || 0;
<<<<<<< HEAD
      const deductionAmount = deliveryFee + platformFee + gstFee;
      const totalAmount = order.total_amount || 0;
      const riderId = order.rider_id;

      const generatePaymentId = () => {
        return 'pay_' + randomBytes(10).toString('hex').substring(0, 14);
      };

=======
      console.log('platformFee', platformFee);
      console.log('deliveryFee', deliveryFee);
      console.log('gstFee', gstFee);
      const deductionAmount = deliveryFee + platformFee + gstFee;
      console.log('Deduction Amount: ', deductionAmount);
      console.log('Deduction Amount In UpdateOrder Status: ', deductionAmount);
      const riderId = order.rider_id;
      console.log('Rider ID In UpdateOrder Status: ', riderId);
      console.log('user In UpdateOrder Status: ', user);
      //generate a payment id similar as razorpay:
      const generatePaymentId = () => {
        return 'pay_' + randomBytes(10).toString('hex').substring(0, 14);
      };
      // 3. Deduct from wallet
>>>>>>> 16bb54a56da59531ddd416ce98ef47579c8eccf0
      const walletUpdateBody: UpdateWalletDto = {
        created_by: user.id,
        user_type: 'rider',
        amount: deductionAmount,
        type: 'debit',
        status: 'completed',
        reason: 'deducted platform_fee and gst',
<<<<<<< HEAD
        currency: 'INR',
        payment_id: generatePaymentId(),
      };

      // Count completed + rejected orders to decide if deduction should be skipped
      const totalOrders = await this.Order.countDocuments({
        rider_id: user.id,
        status: { $in: ['completed', 'rejected'] },
      });
      const skipWalletDeduction = totalOrders < 3;

      const checkSufficientBalance = await this.walletModel.findOne({
        created_by: riderId,
      });

      if (!skipWalletDeduction) {
=======
        currency: 'INR', // or whatever currency you're using
        payment_id: generatePaymentId(), // or generate/null if not applicable
      };
      console.log(
        'walletUpdateBody for ammount deduction from riders wallet',
        walletUpdateBody,
      );
      // Check if the rider has sufficient balance
      // const checkSufficientBalance = await this.walletModel.findOne({
      // created_by: riderId,
      // });
      // if (
      // !checkSufficientBalance ||
      // checkSufficientBalance.balance < deductionAmount
      // ) {
      // throw new HttpException(
      // 'Insufficient balance in rider wallet',
      // HttpStatus.BAD_REQUEST,
      // );
      // }
      // // Deduct the amount from the rider's wallet
      // await this.walletService.updateBalance(walletUpdateBody, user);
      // Check total rider orders (completed or rejected)
      console.log(user, ' tihs is the user ud ');
      const orderCount = await this.Order.countDocuments({
        rider_id: new mongoose.Types.ObjectId(user.id),
        status: { $in: ['completed', 'rejected'] },
      });
      console.log(orderCount, 'thisbis the count of rides');
      console.log(`Rider has ${orderCount} completed/rejected orders`);
      if (orderCount >= 3) {
        // Check if the rider has sufficient balance
        const checkSufficientBalance = await this.walletModel.findOne({
          created_by: riderId,
        });
>>>>>>> 16bb54a56da59531ddd416ce98ef47579c8eccf0
        if (
          !checkSufficientBalance ||
          checkSufficientBalance.balance < deductionAmount
        ) {
          throw new HttpException(
            'Insufficient balance in rider wallet',
            HttpStatus.BAD_REQUEST,
          );
        }
<<<<<<< HEAD

        // Deduct the amount from the rider's wallet
        await this.walletService.updateBalance(walletUpdateBody, user);
      } else {
        console.log('Skipping wallet deduction for one of the first 3 orders');
      }

      // Credit total amount to earnings
      const AddTotalEarningBody: UpdateWalletDto = {
        created_by: user.id,
        user_type: 'rider',
        amount: totalAmount,
        type: 'credit',
        status: 'completed',
        reason: 'added to total earning',
        currency: 'INR',
        payment_id: generatePaymentId(),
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

      const payment = new this.paymentModel({
        order_id: PaymentOrder.order_id,
        razorpay_payment_id: generatePaymentId(),
        amount: PaymentOrder.amount,
        currency: 'INR',
        status: 'completed',
      });

      await payment.save();

      const paymentOrder = await this.paymentOrderModel.findOne({
        order_id: payment.order_id,
      });

      if (!paymentOrder) {
        throw new BadRequestException('Payment record not found');
      }

      paymentOrder.razorpay_payment_id = payment.razorpay_payment_id;
      paymentOrder.status = 'completed';
      await paymentOrder.save();

      await this.walletService.updateBalance(AddTotalEarningBody, {
        ...user,
        parcel_id: parcel_id,
        payment_id: payment.razorpay_payment_id,
      });

      // Mark order as completed
      let data: any = await this.Order.findOneAndUpdate(
        { _id: parcel_id },
        { status: 'completed' },
        { new: true },
      );

=======
        // Deduct the amount from the rider's wallet
        await this.walletService.updateBalance(walletUpdateBody, user);
      } else {
        console.log(
          `Rider has only ${orderCount} orders, skipping wallet deduction for this ride.`,
        );
      }
      //Total Amount:
      // const totalAmount = order.total_amount || 0;
      //Add the amount to riders todays earning and total earning
      // const AddTotalEarningBody: UpdateWalletDto = {
      // created_by: user.id,
      // user_type: 'rider',
      // amount: totalAmount,
      // type: 'credit',
      // status: 'completed',
      // reason: 'added to total earning',
      // currency: 'INR', // or whatever currency you're using
      // payment_id: generatePaymentId(), // or generate/null if not applicable
      // };
      // const parcel_id = new mongoose.Types.ObjectId(updateParcelOrderDto.parcel_id)
      // console.log("parcel_id from parcel.service :",parcel_id)
      // add the amount to the rider's total earning
      // if(AddTotalEarningBody){
      // function generateRazorpayOrderId(): string {
      // const randomString = Math.random().toString(36).substring(2, 18);
      // return `order_${randomString}`;
      // }
      // //creating order for payment
      // const PaymentOrder = new this.paymentOrderModel({
      // order_id: generateRazorpayOrderId(),
      // razorpay_payment_id: '',
      // amount: totalAmount,
      // currency:'INR',
      // receipt: `order_${Date.now()}`,
      // status: 'pending',
      // });
      // await PaymentOrder.save();
      // //creating a payment
      // const payment = new this.paymentModel({
      // order_id: PaymentOrder.order_id,
      // razorpay_payment_id: generatePaymentId(),
      // amount: PaymentOrder.amount,
      // currency: 'INR',
      // status: 'completed',
      // })
      // console.log("Payment schema :",payment);
      // await payment.save();
      // //update Paymentorder status
      // const paymentOrder = await this.paymentOrderModel.findOne({order_id: payment.order_id});
      // if (!PaymentOrder) {
      // throw new BadRequestException('Payment record not found');
      // }
      // console.log("paymentOrder :",paymentOrder)
      // paymentOrder.razorpay_payment_id = payment.razorpay_payment_id;
      // paymentOrder.status = 'completed';
      // await paymentOrder.save();
      // //update ballance
      // await this.walletService.updateBalance(AddTotalEarningBody, {
      // ...user,
      // parcel_id: new mongoose.Types.ObjectId(updateParcelOrderDto.parcel_id),
      // payment_id: payment.razorpay_payment_id
      // });
      // }
      // 2. Try to find an active top-up
      // if active topup exists, then decrease the ride count from the topup
      //if not active tpup exitst
      //then check the wallet has sufficient balance
      //if
      let data: any = await this.Order.findOneAndUpdate(
        { _id: new mongoose.Types.ObjectId(updateParcelOrderDto.parcel_id) },
        { status: 'completed' },
        { new: true },
      );
>>>>>>> 16bb54a56da59531ddd416ce98ef47579c8eccf0
      this.location.server.emit('remove-tracking-id', {
        user_id: data.rider_id,
        order_id: data._id,
      });
<<<<<<< HEAD

      let customer = await this.customerModel.findOne({
        _id: new mongoose.Types.ObjectId(data.customer_id),
      });

      data.vehicle_info = rider_data.vehicle_info;

=======
      let customer = await this.customerModel.findOne({
        _id: new mongoose.Types.ObjectId(data.customer_id),
      });
      data.vehicle_info = rider_data.vehicle_info;
>>>>>>> 16bb54a56da59531ddd416ce98ef47579c8eccf0
      var message: any = {
        notification: {
          title: 'Order delivered',
          body: 'Your order is delivered',
        },
        token: customer.fcm_token,
        data: { notification_data: JSON.stringify(data), route: 'dropped' },
        android: {
          priority: 'high',
        },
        apns: {
          headers: {
            'apns-priority': '10',
          },
          payload: {
            aps: {
              alert: {
                title: 'Order delivered',
                body: 'Your order is delivered',
              },
              'content-available': 1,
            },
          },
        },
      };
<<<<<<< HEAD

=======
>>>>>>> 16bb54a56da59531ddd416ce98ef47579c8eccf0
      await this.firebaseCustomer.messaging().send(message);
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
  async findRiderInRange(findRiderDto: FindRiderDto) {
    let riders = await this.riderService.allRidersWithoutPagination();

    let order = await this.Order.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(findRiderDto.parcel_id) },
      {
        $set: {
          payment_mode: findRiderDto.payment_mode,
          total_amount: findRiderDto.total_amount,
        },
      },
      { new: true },
    );

    let searchRadius = 5; // Start with 5km
    let searchDuration = 20000; // 20 seconds
    let foundRiders = [];

    // Loop to check for riders within 20 seconds
    const startTime = Date.now();
    while (Date.now() - startTime < searchDuration) {
      foundRiders = await this.findRidersWithinRadius(
        riders,
        findRiderDto,
        searchRadius,
        order.total_amount,
      );
      if (foundRiders.length > 0) break; // Stop searching if riders are found
      await this.delay(2000); // Wait for 2 seconds before next check
    }

    // If no riders found, expand search to 10km
    if (foundRiders.length === 0) {
      searchRadius = 10;
      foundRiders = await this.findRidersWithinRadius(
        riders,
        findRiderDto,
        searchRadius,
        order.total_amount,
      );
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
  async matchOtp(user_id: any, matchOtpDto: any) {
    // old code
    // if (matchOtpDto.type == 'sender_otp') {
    //   let data = await this.Order.findOne({
    //     _id: new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
    //     rider_id: new mongoose.Types.ObjectId(user_id),
    //     'parcel_otp.sender_otp': matchOtpDto.otp,
    //   });
    //   if (!data) {
    //     return 'NOT_MATCHED';
    //   } else {
    //     let data = await this.Order.findOneAndUpdate(
    //       {
    //         _id: new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
    //         rider_id: new mongoose.Types.ObjectId(user_id),
    //       },
    //       {
    //         $set: { status: 'picked', tracking_id: uuidv4() },
    //       },
    //       {
    //         new: true,
    //       },
    //     ).select('-rejected_by_riders -parcel_otp');
    //     let data2 = await this.customerModel.findOne({
    //       _id: new mongoose.Types.ObjectId(data.customer_id.toString()),
    //     });
    //     let r = await this.riderModel.findOne({
    //       _id: new mongoose.Types.ObjectId(data.rider_id.toString()),
    //     });

    //     let ndata: any = data;
    //     ndata.route = 'picked';
    //     ndata.vehicle_info = r.vehicle_info;
    //     var message = {
    //       notification: {
    //         title: 'Order picked',
    //         body: 'Your order picked by rider',
    //       },
    //       token: data2.fcm_token,
    //       data: { notification_data: JSON.stringify(ndata), route: 'picked' },
    //       android: {
    //         priority: 'high',
    //       },
    //       apns: {
    //         headers: {
    //           'apns-priority': '10',
    //         },
    //         payload: {
    //           aps: {
    //             alert: {
    //               title: 'Order picked',
    //               body: 'Your order picked by rider',
    //             },
    //             'content-available': 1,
    //           },
    //         },
    //       },
    //     };
    //     await this.firebaseCustomer.messaging().send(message);

    //     return data;
    //   }
    // }

    // new code
    if (matchOtpDto.type == 'sender_otp') {
      let data = await this.Order.findOne({
        _id: new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
        rider_id: new mongoose.Types.ObjectId(user_id),
        'parcel_otp.sender_otp': matchOtpDto.otp,
      });

      if (!data) {
        return 'NOT_MATCHED';
      } else {
        // Update order status and return the updated document
        let updatedOrder = await this.Order.findOneAndUpdate(
          {
            _id: new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
            rider_id: new mongoose.Types.ObjectId(user_id),
          },
          {
            $set: { status: 'picked', tracking_id: Math.random().toString(36).substring(2, 8).toUpperCase() },
            // $set: { status: 'picked', tracking_id: uuidv4() },
          },
          {
            new: true, // Return the updated document
          },
        ).select('-rejected_by_riders -parcel_otp');

        // Fetch customer details
        let customer = await this.customerModel.findOne({
          _id: new mongoose.Types.ObjectId(updatedOrder.customer_id.toString()),
        });

        // Fetch rider details
        let rider = await this.riderModel.findOne({
          _id: new mongoose.Types.ObjectId(updatedOrder.rider_id.toString()),
        });

        // Append additional data
        let ndata: any = updatedOrder.toObject();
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

        // Prepare push notification
        var message = {
          notification: {
            title: 'Order picked',
            body: 'Your order picked by rider',
          },
          token: customer.fcm_token,
          data: { notification_data: JSON.stringify(ndata), route: 'picked' },
          android: {
            priority: 'high',
          },
          apns: {
            headers: {
              'apns-priority': '10',
            },
            payload: {
              aps: {
                alert: {
                  title: 'Order picked',
                  body: 'Your order picked by rider',
                },
                'content-available': 1,
              },
            },
          },
        };

        await this.firebaseCustomer.messaging().send(message);
        return ndata;
      }
    }

    if (matchOtpDto.type == 'receiver_otp') {
      let out = await this.Order.findOne({
        _id: new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
        rider_id: new mongoose.Types.ObjectId(user_id),
        'parcel_otp.receiver_otp': matchOtpDto.otp,
      });
      if (!out) {
        return 'NOT_MATCHED';
      } else {
        let u = await this.Order.findOneAndUpdate(
          {
            _id: new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
            rider_id: new mongoose.Types.ObjectId(user_id),
          },
          {
            $set: { status: 'delivered' },
          },
          {
            new: true,
          },
        ).select('-rejected_by_riders -parcel_otp');
        let riderAvailableDto = new RiderAvailableDto();
        riderAvailableDto.availability_status = 'available';
        let rider_data = await this.riderService.updateRiderAvailability(
          riderAvailableDto,
          user_id,
        );
        let data2 = await this.customerModel.findOne({
          _id: new mongoose.Types.ObjectId(u.customer_id.toString()),
        });
        let ndata: any = u;
        ndata.route = 'dropped';
        ndata.vehicle_info = rider_data.vehicle_info;
        let message = {
          notification: {
            title: 'Order delivered',
            body: 'Your order is delivered',
          },
          token: data2.fcm_token,
          data: { notification_data: JSON.stringify(ndata), route: 'dropped' },
          android: {
            priority: 'high',
          },
          apns: {
            headers: {
              'apns-priority': '10',
            },
            payload: {
              aps: {
                alert: {
                  title: 'Order delivered',
                  body: 'Your order is delivered',
                },
                'content-available': 1,
              },
            },
          },
        };
        await this.firebaseCustomer.messaging().send(message);
        return u;
      }

      //  else{
      //   let u= await  this.Order.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
      //   "rider_id":new mongoose.Types.ObjectId(user_id)},
      //  {
      //    $set:{"status":"delivered"}
      //  },{
      //   new:true
      //  }).select('-rejected_by_riders -parcel_otp')
      //  let riderAvailableDto=new RiderAvailableDto();
      //  riderAvailableDto.availability_status='available'
      //  let rider_data=await this.riderService.updateRiderAvailability(riderAvailableDto,user_id);
      //   return rider_data
      // }
    }
    return 'WRONG';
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
}
