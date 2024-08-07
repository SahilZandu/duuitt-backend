import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateRiderDto } from './dto/create-rider.dto';
import { UpdateRiderDto } from './dto/update-rider.dto';
import { Rider } from './entities/rider.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { encryptPassword } from 'src/common/utilities/encrypting_&_decrypting_password';

@Injectable()
export class RidersService {
  constructor(
    @InjectRepository(Rider)
    private readonly riderRepository: Repository<Rider>,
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

  findOne(id: number) {
    return `This action returns a #${id} rider`;
  }

  update(id: number, updateRiderDto: UpdateRiderDto) {
    return `This action updates a #${id} rider`;
  }

  remove(id: number) {
    return `This action removes a #${id} rider`;
  }

  // finding a customer by it's phone number
  async findOneByPhone(phone: string): Promise<Rider | undefined> {
    return this.riderRepository.findOne({
      where: { phone },
    });
  }

  // finding a customer by it's email
  async findOneByEmail(email: string): Promise<Rider | undefined> {
    return this.riderRepository.findOne({
      where: { email },
    });
  }
}
