import {
  BadRequestException,
  Injectable,
  NotFoundException,
  HttpStatus
} from '@nestjs/common';
import { CreateRiderDto } from './dto/create-rider.dto';
import { UpdateRiderDto } from './dto/update-rider.dto';
import { Rider } from './entities/rider.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose,{ Model } from 'mongoose';
import { encryptPassword } from 'src/common/utilities/encrypting_&_decrypting_password';
import { generateNumericOtp } from 'src/common/utilities/generateOtp';
import { EmailService } from 'src/common/utilities/send_emails';

@Injectable()
export class RidersService {
  constructor(
    @InjectModel(Rider.name) private readonly riderModel: Model<Rider>,
    private readonly emailService: EmailService,
  ) {}

  async create(createRiderDto: CreateRiderDto,request:any) {
    try {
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
          const { _id, email, lastLogin, phone } = riderToSave;
          return { _id, email, lastLogin, phone };
        } else {
          const { _id, email, lastLogin, phone } = rider;
          return { _id, email, lastLogin, phone };
        }
      } else if (createRiderDto.email) {
        if (!createRiderDto.password) {
          throw new BadRequestException('Please provide password');
        }
        rider = await this.riderModel
          .findOne({ email: createRiderDto.email })
          .exec();
        if (!rider) {
          encryptedPassword = await encryptPassword(createRiderDto.password);
          riderToSave = new this.riderModel({
            ...createRiderDto,
            password: encryptedPassword,
            createdAt: new Date(),
          });
          await riderToSave.save();
          const { _id, email, lastLogin, phone } = riderToSave;
          return { _id, email, lastLogin, phone };
        } else {
          const { _id, email, lastLogin, phone } = rider;
          return { _id, email, lastLogin, phone };
        }
      } else {
        throw new BadRequestException(
          'Please either provide phone number or email',
        );
      }
    } catch (error) {
      throw new BadRequestException(error.message);
    }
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

  async findOneByPhone(phone: string): Promise<Rider | null> {
    return this.riderModel.findOne({ phone }).exec();
  }

  async findOneByEmail(email: string): Promise<Rider | null> {
    return this.riderModel.findOne({ email }).exec();
  }

  async getLoggedInRiderInfo(req: any) {
    const riderId = req.user.id;

    return this.riderModel.findById(riderId).select('_id phone email').exec();
  }

  async sendOtp(phone: string, email: string) {
    let rider: Rider | null;
    let otp: number;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // OTP valid for 15 minutes

    if (phone) {
      rider = await this.findOneByPhone(phone);
    } else if (email) {
      rider = await this.findOneByEmail(email);
    } else {
      throw new BadRequestException(
        'Please provide either phone number or email',
      );
    }

    if (rider) {
      otp = generateNumericOtp(4);

      if (phone) {
        await this.riderModel
          .updateOne({ phone }, { otp, otpExpiresAt: expiresAt })
          .exec();
        return `Your OTP code is ${otp}. It is valid for 15 minutes.`;
      } else if (email) {
        await this.emailService.sendEmail(
          email,
          'Your OTP Code',
          `Your OTP code is ${otp}. It is valid for 15 minutes.`,
        );
        await this.riderModel
          .updateOne({ email }, { otp, otpExpiresAt: expiresAt })
          .exec();
        return 'OTP has been sent successfully';
      }
    } else {
      throw new NotFoundException(
        'Customer with this phone number or email does not exist',
      );
    }
  }

  async verifyOtp(phone?: string, email?: string, otp?: number) {
    let rider: Rider | null;

    if (phone) {
      rider = await this.findOneByPhone(phone);
    } else if (email) {
      rider = await this.findOneByEmail(email);
    } else {
      throw new BadRequestException(
        'Please provide either phone number or email',
      );
    }

    if (!rider || rider.otp === null || rider.otpExpiresAt === null) {
      throw new BadRequestException(
        'OTP has not been generated for this phone number or email',
      );
    }

    if (Date.now() > new Date(rider.otpExpiresAt).getTime()) {
      await this.riderModel
        .updateOne(
          { [phone ? 'phone' : 'email']: phone || email },
          { otp: null, otpExpiresAt: null },
        )
        .exec();
      throw new BadRequestException('OTP has expired');
    }

    if (rider.otp !== otp) {
      rider.noOfTries += 1;

      if (rider.noOfTries >= 3) {
        await this.riderModel
          .updateOne(
            { [phone ? 'phone' : 'email']: phone || email },
            { otp: null, otpExpiresAt: null, noOfTries: 0 },
          )
          .exec();
        throw new BadRequestException(
          'Maximum OTP attempts reached. Please resend OTP.',
        );
      } else {
        await this.riderModel
          .updateOne(
            { [phone ? 'phone' : 'email']: phone || email },
            { noOfTries: rider.noOfTries },
          )
          .exec();
        throw new BadRequestException('Invalid OTP');
      }
    }

    await this.riderModel
      .updateOne(
        { [phone ? 'phone' : 'email']: phone || email },
        { otp: null, otpExpiresAt: null, noOfTries: 0 },
      )
      .exec();

    return { _id: rider._id, phone: rider.phone, email: rider.email };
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
  async online(request){
   return await this.riderModel.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(request.user.id)},
   {"isOnline":request.body.is_online}, { returnOriginal: false })
  }
async addAddress(data,request){
  /********** add new address *******************/
  if(data.type=='add'){
    let address= await this.riderModel.findOne({"_id":new mongoose.Types.ObjectId(request.user.id), 
                 "addresses.title":data.title})
      if(address){
        return {
          "statusCode":HttpStatus.OK,
          "data":null,
          "status":"faliure",
          "message":"Address already exist"
         }
      }
      else{
        let output= await this.riderModel.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(request.user.id)},
        {$push:{"addresses":{"title":data.title,'address':data.address}}}, 
        { returnOriginal: false ,new: true, upsert: true})
        return {
          "statusCode":HttpStatus.OK,
          "data":output,
          "status":"success",
          "message":""
         }
      }
  }
/******************************** */
  if(data.type=='update'){
  let output= await this.riderModel.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(request.user.id)
      , 'addresses.title':data.title},
     {$set:{"addresses.$.address":data.address}}, 
    { new: true });
     if(output){
      return {
        "statusCode":HttpStatus.OK,
        "data":output,
        "status":"success",
        "message":"Address updated successfully"
       }
     }
     else{
      return {
        "statusCode":HttpStatus.OK,
        "data":null,
        "status":"faliure",
        "message":"Record does not exist"
       }
     }
  }
  if(data.type=='delete'){
    let output= await this.riderModel.findOneAndUpdate({"_id":new mongoose.Types.ObjectId(request.user.id)},
    {$pull:{"addresses":{"title":data.title}}}, 
    { returnOriginal: false ,new: true, upsert: true})
    if(output){
      return {
        "statusCode":HttpStatus.OK,
        "data":output,
        "status":"success",
        "message":"Address deleted successfully"
       }
    }
    else{
      return {
        "statusCode":HttpStatus.OK,
        "data":null,
        "status":"faliure",
        "message":"Something went wrong"
       }
    }
  }
 

 }
}
