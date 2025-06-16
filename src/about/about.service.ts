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

  async updateAbout(dto: UpdateAboutDto) {
    const existing = await this.aboutModel.findOne();
    if (existing) {
      return await this.aboutModel.findByIdAndUpdate(existing._id, dto, {
        new: true,
      });
    }
    return await this.aboutModel.create(dto);
  }

  async getAbout() {
    const data = await this.aboutModel.findOne();
    if (!data) {
      return null;
    }
    return data;
  }
}
