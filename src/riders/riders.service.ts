import {
  BadRequestException,
  Injectable,
  NotFoundException,
  HttpStatus,
  Inject,
  forwardRef
} from '@nestjs/common';
import { CreateRiderDto } from './dto/create-rider.dto';
import { UpdateRiderDto } from './dto/update-rider.dto';
import { Rider } from './entities/rider.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose,{ Model } from 'mongoose';
import { encryptPassword ,decryptPassword} from 'src/common/utilities/encrypting_&_decrypting_password';
import { generateNumericOtp } from 'src/common/utilities/generateOtp';
import { EmailService } from 'src/common/utilities/send_emails';
import {AuthService} from "../auth/auth.service"
import { _500_error } from 'src/common/utilities/500';

@Injectable()
export class RidersService {
  constructor(
    @InjectModel(Rider.name) private readonly riderModel: Model<Rider>,
    private readonly emailService: EmailService,
    @Inject(forwardRef(() => AuthService))
    private readonly authService: AuthService,
  ) {}

  async create(createRiderDto: CreateRiderDto,request:any) {
      let rider: Rider | null;
      let encryptedPassword: string;
      let riderToSave: Rider;
      if (createRiderDto.phone) {
        rider = await this.riderModel
          .findOne({ phone: createRiderDto.phone })
          .exec();
        if (!rider) {
          riderToSave = new this.riderModel({
            ...createRiderDto,
            createdAt: new Date(),
          });

          await riderToSave.save();
          const { _id, email, phone } = riderToSave;
          const otp = await this.sendOtp(phone,email)
          return  otp;
        } else {
          const { _id, email, phone } = rider;
          const otp = await this.sendOtp(phone,email)
          return  otp;
        }
      } else if (createRiderDto.email) {
        
        rider = await this.riderModel
          .findOne({ email: createRiderDto.email })
          .exec();

        if (!rider) {
          encryptedPassword = await encryptPassword(createRiderDto.password);
          riderToSave = new this.riderModel({
            ...createRiderDto,
            password: encryptedPassword,
            no_of_tries:0,
            createdAt: new Date(),
          });
          await riderToSave.save();
          const { _id, email, phone } = riderToSave;
          const otp = await this.sendOtp(phone,email)
          return  otp ;
        } else {
          const { email, phone } = createRiderDto;
          
          const otp = await this.sendOtp( phone,email)
          
          //console.log("pppp",otp);
          return otp

        }
      } 
    
  }
 async updateBasicInfo(basicInfoDto,rider_id){
   if(await this.riderModel.findOne({$or:[{"email":basicInfoDto.email,"_id":{$ne:rider_id}},
   {"phone":basicInfoDto.phone,"_id":{$ne:rider_id}}
   ]}))
    {
      return "ALREADY_EXIST";
   }
   return await this.riderModel.findOneAndUpdate({
    "_id":new mongoose.Types.ObjectId(rider_id)},
  {
    $set:{ ...basicInfoDto }
  },
  {
    new:true
  }
)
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
  async allRidersWithoutPagination(){
   return  await this.riderModel.find({"is_deleted":false,"is_online":true,"availability_status":"available"})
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
 async updateRider(dto,rider_id){


  if (typeof dto === 'string') {
    dto = { value: dto }; // Convert string to an object with a 'value' key (or another key as needed)
  }
   const user=  await this.riderModel.findOneAndUpdate({
      "_id":new mongoose.Types.ObjectId(rider_id)
    },
     {
      $set:{...dto}
     },
     {
      new:true,runValidators: true
     }
  );
  if (!user) {
    console.log('No rider found with that ID.');
    return null; // or handle accordingly
  }
  console.log(user)
  if(user.profile_pic 
    && user.vehicle_info && user.vehicle_info.vehicle_type
    && user.vehicle_license && user.vehicle_license.license_number 
    && user.rc && user.rc.expiry_date && user.aadhar 
    && user.aadhar.aadhar_number
    && user.pan && user.pan.pan_number
    && user.vehicle_insurance && user.vehicle_insurance.expiry_date
    && user.pcc && user.pcc.expiry_date
  ){

    let x=await this.riderModel.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(rider_id)},
    {
      $set:{is_profile_completed:true}
    },
    {
      new:true
    })
    return x  
   
  }

  return user
 }
  async update(id: string, updateRiderDto: UpdateRiderDto) {
    const existingRider = await this.riderModel.findById(id).exec();

    if (!existingRider) {
      throw new NotFoundException(`Rider with ID ${id} not found`);
    }

    // Handle document timestamps
    const updateFields = [
      'vehicleRegistration',
      'drivingLicense',
      'aadhaar',
      'panCard',
      'registrationCertificate',
      'vehicleInsurance',
      'policeClearance',
    ];

    const updateData = {
      ...updateRiderDto,
      updatedAt: new Date(),
    };

    for (const field of updateFields) {
      if (updateRiderDto.documents && updateRiderDto.documents[field]) {
        if (existingRider.documents && existingRider.documents[field]) {
          updateData.documents = {
            ...updateData.documents,
            [field]: {
              ...updateData.documents[field],
              updatedAt: new Date(),
            },
          };
        } else {
          updateData.documents = {
            ...updateData.documents,
            [field]: {
              uploadedAt: new Date(),
              ...updateData.documents[field],
            },
          };
        }
      }
    }

    return this.riderModel
      .findByIdAndUpdate(id, updateData, { new: true })
      .exec();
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
  async forgetPassword({email}){
    let data= await this.findOneByEmail(email)
      if(data){
        const otp = await this.sendOtp(null,email)
        return { otp };
      }
      else{
        return false;
      }
  }
  async sendOtp(phone?: number, email?: string) {
    let customer: Rider | null;
    let otp: number;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // OTP valid for 15 minutes

    if (phone) {
      customer = await this.findOneByPhone(phone);
    } else if (email) {
      customer = await this.findOneByEmail(email);
    } 
    if (customer) {
      // otp = generateNumericOtp(4);
      otp = 1234;
   
      if (phone) {
        customer.otp = otp;
        customer.otpExpiresAt = expiresAt;
        await customer.save();
        return { otp };
      } else if (email) {
        await this.emailService.sendEmail(
          email,
          'Your OTP Code',
          `Your OTP code is ${otp}. It is valid for 15 minutes.`,
        );
        customer.otp = otp;
        customer.otpExpiresAt = expiresAt;
          await customer.save();


        return otp;
      }
    } else {
        return false;
    }
  }

  async verifyOtp(request:any,phone?: number, email?: string, otp?: number) {
    let customer: Rider | null;
    if (phone) {
      customer = await this.findOneByPhone(phone);
    } else if (email) {
      customer = await this.findOneByEmail(email);
    } 
     if(!customer){
        return "NOT_EXIST";
     }
    if(customer.otp==otp && Date.now() > customer.otpExpiresAt.getTime()) {
      customer.otp = null;
      customer.otpExpiresAt = null;
      customer.no_of_tries = 0;
      await customer.save();
      return "OTP_EXPIRED"; 
    }
    if (customer.otp !== otp) {
      customer.no_of_tries += 1;

      if (customer.no_of_tries >= 3) {
        customer.otp = null;
        customer.otpExpiresAt = null;
        customer.no_of_tries = 0;
        await customer.save();
        return "LIMIT_REACHED"
        // throw new BadRequestException(
         // 'Maximum OTP attempts reached. Please resend OTP.',
        //);
      } else {
        await customer.save();
        return "INVALID_OTP";
      }
    }
    if(customer.otp==otp){
      customer.otp = null;
      customer.otpExpiresAt = null;
      customer.no_of_tries = 0;
      let upc=await customer.save();

      if(request.body.api_type=='update_password'){
          return "OTP_VERIFIED"
      } 
       request.user=upc;
      request.body.type="rider"
      let rider= await this.authService.login(request)
       rider.access_token=request.user.token
       return rider;
    }
   
  return "faliure";
    //let token=await this.authService.login(request);
    //return { _id: customer._id, phone: customer.phone, email: customer.email, access_token:token };
    
  }

  async updatePassword(newPassword,confirmPassword,email){
    let customer=await this.findOneByEmail(email);
     if(!customer){
       return "NOT_EXIST";
     }
     else{
      let decryptedPassword = await decryptPassword(customer.password,newPassword);
      if(decryptedPassword==newPassword){
          return "OLD_PASSWORD"
      }
     let encPassword= await encryptPassword(newPassword);
      if(encPassword){
        customer.password = encPassword;
        await customer.save();
        return "PASSWORD_UPDATED";
      }
     }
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
  async online(rider_id,is_online){
   
   let data= await this.riderModel.findOneAndUpdate(
    {"_id":new mongoose.Types.ObjectId(rider_id)},
    {
    $set:{"is_online":is_online}
     }, 
     { new:true })
   return data;
  }
   async AllOrders(){
      return "okk";
   }
  async getAvailaleRiders(){
    return await this.riderModel.find({"is_deleted":false,"is_online":true,"availability_status":'available'})
  }  
  async updateProfile(riderProfileDto,rider_id){
    let user= await this.riderModel.findOne({ $and: [
      { email: { $ne: null } },          // Exclude null
      { email: { $ne: '' } },            // Exclude empty string
      { email: riderProfileDto.email }    // Match the given email
  ],"_id":{$ne:rider_id}});
     if(user){
       return 'EMAIL_EXIST';
     } 
    user=await this.riderModel.findOne({$and: [
      { phone: { $ne: null } },         // Exclude null
      { phone: { $ne: '' } },           // Exclude empty string
      { phone: riderProfileDto.phone },  // Match the given phone
  ],"_id":{$ne:rider_id}});
    if(user){
      console.log(user);
     return 'PHONE_EXIST';
  } 
   return await this.riderModel.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(rider_id)},
   {$set:riderProfileDto},{new:true});
   }
  async updateLocation(rider_id,data){
    return await this.riderModel.findOneAndUpdate({
      "_id":new mongoose.Types.ObjectId(rider_id)
    },
    {
      $set:{...data}
    },
    {
      new:true
    }


  )
  }
  async updateRiderAvailability(riderAvailabilityDto,rider_id){
    
    return  await this.riderModel.findOneAndUpdate({
      "_id":new mongoose.Types.ObjectId(rider_id)
    },{
      $set:{...riderAvailabilityDto}
    },
    {
      new:true
    }
  )

  }
  async matchOtp(rider_id:any,matchOtpDto:any,Parcel:any) {
    if(matchOtpDto.type=='sender_otp'){
      return  await Parcel.exists({"parcel_id":new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
        "parcel_otp.sender_otp":matchOtpDto.otp,
       })
    }
    if(matchOtpDto.type=='receiver_otp'){
      return await Parcel.exists({"parcel_id":new mongoose.Types.ObjectId(matchOtpDto.parcel_id),
      "parcel_otp.receiver_otp":matchOtpDto.otp,
     })
    }
    return null;
  
  
  } 
  

}
