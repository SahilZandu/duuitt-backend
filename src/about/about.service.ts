import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { About } from './entities/about.entity';
import { UpdateAboutDto } from './dto/update-about.dto';

@Injectable()
export class AboutService {
  constructor(
    @InjectModel(About.name) private readonly aboutModel: Model<About>,
  ) {}

  async getAboutByType(type: string) {
    return await this.aboutModel.findOne({ type });
  }

  async updateAboutByType(dto: UpdateAboutDto) {
    const existing = await this.aboutModel.findOne({ type: dto.type });
    if (existing) {
      return await this.aboutModel.findOneAndUpdate({ type: dto.type }, dto, {
        new: true,
      });
    }
    return await this.aboutModel.create(dto);
  }
}
