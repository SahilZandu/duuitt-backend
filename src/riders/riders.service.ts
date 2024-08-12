import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateRiderDto } from './dto/create-rider.dto';
import { UpdateRiderDto } from './dto/update-rider.dto';
import { Rider } from './entities/rider.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { encryptPassword } from 'src/common/utilities/encrypting_&_decrypting_password';
import { ObjectId } from 'mongodb';
import { generateNumericOtp } from 'src/common/utilities/generateOtp';
import { EmailService } from 'src/common/utilities/send_emails';

@Injectable()
export class RidersService {
  constructor(
    @InjectRepository(Rider)
    private readonly riderRepository: Repository<Rider>,
    private readonly emailService: EmailService,
  ) {}
  async create(createRiderDto: CreateRiderDto) {
    try {
      let rider: Rider;
      let encryptedPassword: string;
      let riderToSave: Rider;

      console.log('crateRiderDto', createRiderDto);
      if (createRiderDto.phone) {
        rider = await this.riderRepository.findOne({
          where: { phone: createRiderDto.phone },
        });
        if (!rider) {
          riderToSave = this.riderRepository.create({
            ...createRiderDto,
            createdAt: new Date(),
          });
          await this.riderRepository.save(riderToSave);
          const { _id, email, lastLogin, phone } = riderToSave;
          return { _id, email, lastLogin, phone };
        } else {
          const { _id, email, lastLogin, phone } = rider;
          return { _id, email, lastLogin, phone };
        }
      } else if (createRiderDto.email) {
        console.log('Coming here');
        if (!createRiderDto.password) {
          throw new BadRequestException('Please provide password');
        }
        rider = await this.riderRepository.findOne({
          where: { email: createRiderDto.email },
        });
        if (!rider) {
          encryptedPassword = await encryptPassword(createRiderDto.password);
          riderToSave = this.riderRepository.create({
            ...createRiderDto,
            password: encryptedPassword,
            createdAt: new Date(),
          });
          this.riderRepository.save(riderToSave);
          const { _id, email, lastLogin, phone } = riderToSave;
          return { _id, email, lastLogin, phone };
        } else {
          const { _id, email, lastLogin, phone } = rider;
          return { _id, email, lastLogin, phone };
        }
      } else {
        throw new BadRequestException(
          'Please either provide phone no or email',
        );
      }
    } catch (error) {
      throw new BadRequestException(error.response);
    }
  }

  async findAll(limit: number = 10, page: number = 1, selectFields?: string[]) {
    const skip = (page - 1) * limit;

    // Type assertion for selectFields
    const select =
      selectFields && selectFields.every((field) => field in Rider)
        ? (selectFields as (keyof Rider)[])
        : undefined;

    const [riders, total] = await this.riderRepository.findAndCount({
      skip,
      take: limit,
      order: { _id: 'ASC' },
      select,
    });

    return {
      riders,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string) {
    const rider = await this.riderRepository.findOne({
      where: { _id: new ObjectId(id) },
      select: ['_id', 'firstName', 'lastName', 'email', 'phone'],
    });

    if (!rider) {
      throw new BadRequestException(`rider with id ${id} does not exist`);
    } else {
      return rider;
    }
  }

  async update(id: string, updateRiderDto: UpdateRiderDto) {
    const existingRider: any = await this.riderRepository.findOne({
      where: { _id: new ObjectId(id) },
    });

    const rider = await this.riderRepository.preload({
      _id: new ObjectId(id),
      ...updateRiderDto,
      updatedAt: new Date(),
    });

    if (!rider) {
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

    for (const field of updateFields) {
      if (updateRiderDto.documents && updateRiderDto.documents[field]) {
        if (existingRider.documents && existingRider.documents[field]) {
          rider.documents[field].updatedAt = new Date();
        } else {
          if (!rider.documents) rider.documents = {};
          if (!rider.documents[field]) rider.documents[field] = {};
          rider.documents[field].uploadedAt = new Date();
        }
      }
    }
    return this.riderRepository.save(rider);
  }

  // async remove(req: any, id: string) {
  //   return `This action removes a #${id} rider`;
  // }

  // finding a rider by it's phone number
  async findOneByPhone(phone: string): Promise<Rider | undefined> {
    return this.riderRepository.findOne({
      where: { phone },
    });
  }

  // finding a rider by it's email
  async findOneByEmail(email: string): Promise<Rider | undefined> {
    return this.riderRepository.findOne({
      where: { email },
    });
  }

  // getting loggedInRiderInfo
  async getLoggedInRiderInfo(req: any) {
    const riderId = req.user.id;

    console.log(
      '🚀 ~ RidersService ~ getLoggedInRiderInfo ~ riderId:',
      riderId,
    );

    return await this.riderRepository.findOne({
      where: { _id: new ObjectId(riderId) },
      select: {
        _id: true,
        phone: true,
        email: true,
      },
    });
  }

  // generating otp
  async sendOtp(phone: string, email: string) {
    let rider: Rider;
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
      // Generate a 4-digit numeric OTP
      otp = generateNumericOtp(4);

      if (phone) {
        // Update OTP and expiration time in the database
        await this.riderRepository.update(
          { phone },
          { otp, otpExpiresAt: expiresAt },
        );
        return `Your OTP code is ${otp}. It is valid for 15 minutes.`; // Return OTP for demo purposes; in a real app, don't expose it
      } else if (email) {
        // Send OTP via email
        await this.emailService.sendEmail(
          email,
          'Your OTP Code',
          `Your OTP code is ${otp}. It is valid for 15 minutes.`,
        );
        // Update OTP and expiration time in the database
        await this.riderRepository.update(
          { email },
          { otp, otpExpiresAt: expiresAt },
        );
        return 'OTP has been sent successfully';
      }
    } else {
      throw new NotFoundException(
        'Customer with this phone number or email does not exist',
      );
    }
  }

  // verifying otp
  async verifyOtp(phone?: string, email?: string, otp?: number) {
    let rider: Rider;

    // Find rider based on phone or email
    if (phone) {
      rider = await this.findOneByPhone(phone);
    } else if (email) {
      rider = await this.findOneByEmail(email);
    } else {
      throw new BadRequestException(
        'Please provide either phone number or email',
      );
    }

    // Check if rider exists and has an OTP
    if (!rider || rider.otp === null || rider.otpExpiresAt === null) {
      throw new BadRequestException(
        'OTP has not been generated for this phone number or email',
      );
    }

    // Check if OTP has expired
    if (Date.now() > new Date(rider.otpExpiresAt).getTime()) {
      // Clear OTP and expiration time
      await this.riderRepository.update(
        { [phone ? 'phone' : 'email']: phone || email },
        { otp: null, otpExpiresAt: null },
      );
      throw new BadRequestException('OTP has expired');
    }

    // Check if OTP is valid
    if (rider.otp !== otp) {
      // Increment number of attempts
      rider.noOfTries += 1;

      // Check if the maximum number of attempts has been reached
      if (rider.noOfTries >= 3) {
        // Clear OTP and expiration time
        await this.riderRepository.update(
          { [phone ? 'phone' : 'email']: phone || email },
          { otp: null, otpExpiresAt: null, noOfTries: 0 }, // Reset attempts
        );
        throw new BadRequestException(
          'Maximum OTP attempts reached. Please resend OTP.',
        );
      } else {
        await this.riderRepository.update(
          { [phone ? 'phone' : 'email']: phone || email },
          { noOfTries: rider.noOfTries },
        );
        throw new BadRequestException('Invalid OTP');
      }
    }

    // OTP is valid, clear it from the database and reset attempts
    await this.riderRepository.update(
      { [phone ? 'phone' : 'email']: phone || email },
      { otp: null, otpExpiresAt: null, noOfTries: 0 }, // Reset attempts
    );

    return { _id: rider._id, phone: rider.phone, email: rider.email };
  }

  // uploading files
  async uploadDocumentFile(
    riderId: string,
    documentType: string,
    fileType: 'front' | 'back' | 'single',
    file: Express.Multer.File,
  ) {
    console.log({ riderId, documentType, fileType, file });
    // return { message: 'hi' };
    const rider = await this.riderRepository.findOne({
      where: { _id: new ObjectId(riderId) },
    });

    if (!rider) {
      throw new NotFoundException(`Rider with ID ${riderId} not found`);
    }

    const fieldPaths: Record<string, any> = {
      drivingLicense: {
        front: 'documents.drivingLicense.frontSideOfDlPic',
        back: 'documents.drivingLicense.backSideOfDlPic',
      },
      aadhaar: {
        front: 'documents.aadhaar.frontSideOfAadhaarPic',
        back: 'documents.aadhaar.backSideOfAadhaarPic',
      },
      panCard: {
        front: 'documents.panCard.frontSideOfPanCardPic',
        back: 'documents.panCard.backSideOfPanCardPic',
      },
      registrationCertificate: {
        front: 'documents.registrationCertificate.frontSideOfRcPic',
        back: 'documents.registrationCertificate.backSideOfRcPic',
      },
      vehicleInsurance: {
        single: 'documents.vehicleInsurance.insurancePic',
      },
      policeClearance: {
        single: 'documents.policeClearance.pccPic',
      },
      profilePic: { single: 'documents.profilePic.dpPic' },
    };

    if (
      !(documentType in fieldPaths) ||
      !(fileType in fieldPaths[documentType])
    ) {
      throw new BadRequestException(`Invalid document type or file type`);
    }

    const documentField = fieldPaths[documentType][fileType];

    // Set the image URL in the respective field
    const updatedDocumentField = { [documentField]: file.path };

    // Handle the timestamps for uploading or updating
    const timestampFields = {
      [`documents.${documentType}.uploadedAt`]: rider.documents?.[documentType]
        ? rider.documents[documentType].uploadedAt || new Date()
        : new Date(),
      [`documents.${documentType}.updatedAt`]: new Date(),
    };

    // Update the document field in the rider entity
    await this.riderRepository.update(
      { _id: new ObjectId(riderId) },
      { ...updatedDocumentField, ...timestampFields },
    );

    return `Document ${documentType} (${fileType}) uploaded successfully`;
  }
}
