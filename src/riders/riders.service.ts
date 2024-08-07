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

      if (createRiderDto.phone) {
        rider = await this.riderRepository.findOne({
          where: { phone: createRiderDto.phone },
        });
        if (!rider) {
          this.riderRepository.save(createRiderDto);
          return this.riderRepository.create(createRiderDto);
        }
      } else if (createRiderDto.email) {
        if (!createRiderDto.password) {
          throw new BadRequestException('Please provide password');
        }
        rider = await this.riderRepository.findOne({
          where: { email: createRiderDto.email },
        });
        if (!rider) {
          encryptedPassword = await encryptPassword(createRiderDto.password);
          this.riderRepository.save({
            ...createRiderDto,
            password: encryptedPassword,
          });
          return this.riderRepository.create(createRiderDto);
        }
      } else {
        throw new BadRequestException(
          'Please either provide phone no or email',
        );
      }
    } catch (error) {
      throw new BadRequestException('Something went wrong');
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

  async findOne(req: any, id: string) {
    if (req.user.id !== id) {
      throw new BadRequestException(
        'You are not allowed to perform this action',
      );
    }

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

  async update(req: any, id: string, updateRiderDto: UpdateRiderDto) {
    if (req.user.id !== id) {
      throw new BadRequestException('Invalid token');
    }
    const customer = await this.riderRepository.preload({
      _id: new ObjectId(id),
      ...updateRiderDto,
    });

    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }

    return this.riderRepository.save(customer);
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
  async getLoggedInCustomerInfo(req: any) {
    const riderId = req.user.id;

    console.log(
      '🚀 ~ RidersService ~ getLoggedInCustomerInfo ~ riderId:',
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

  // verifying an OTP sent to a customer
  async verifyOtp(phone?: string, email?: string, otp?: number) {
    let rider: Rider;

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
      // Clear OTP and expiration time
      await this.riderRepository.update(
        { [phone ? 'phone' : 'email']: phone || email },
        { otp: null, otpExpiresAt: null },
      );
      throw new BadRequestException('OTP has expired');
    }

    if (rider.otp !== otp) {
      throw new BadRequestException('Invalid OTP');
    }

    // OTP is valid, clear it from the database
    await this.riderRepository.update(
      { [phone ? 'phone' : 'email']: phone || email },
      { otp: null, otpExpiresAt: null },
    );

    return await this.riderRepository.findOne({
      where: { [phone ? 'phone' : 'email']: phone || email },
    });
  }
}
