import { Injectable } from '@nestjs/common';
import { CreateAdminDto } from './dto/create-admin.dto';
import { UpdateAdminDto } from './dto/update-admin.dto';
import { Admin } from './entities/admin.entity';

import mongoose, { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { AuthService } from '../auth/auth.service';
import {
  decryptPassword,
  encryptPassword,
} from 'src/common/utilities/encrypting_&_decrypting_password';
@Injectable()
export class AdminService {
  constructor(
    @InjectModel(Admin.name) private readonly adminModel: Model<Admin>,
    private readonly authService: AuthService,
  ) {}
  async create(createAdminDto: CreateAdminDto, request) {
    console.log(request, ' this isthe data');
    let admin = await this.adminModel.findOne({ email: 'admin@example.com' }).exec();
    if (admin) {
      return 'ALREADY_EXIST';
    } else {
      let enc = await encryptPassword(createAdminDto.password);
      let admin = new this.adminModel({
        email: createAdminDto.email,
        password: enc,
        phone: createAdminDto.phone,
      });
      admin = await admin.save();
      request.user = admin;
      request.body.type = 'admin';
      let user = await this.authService.login(request);
      user.access_token = request.user.token;
      return user;
    }
  }

  async login(email, password, request) {
    let data = await this.adminModel.findOne({ email: email }).exec();

    if (!data) {
      return 'NOT_FOUND';
    }
    let enc = await decryptPassword(data.password, password);
    if (password != enc) {
      return 'PASSWORD_NOT_FOUND';
    }
    request.user = data;
    request.body.type = 'admin';
    let user = await this.authService.login(request);
    user.access_token = request.user.token;
    return user;
    return data;
  }

  findAll() {
    return `This action returns all admin`;
  }

  findOne(id: number) {
    return `This action returns a #${id} admin`;
  }

  update(id: number, updateAdminDto: UpdateAdminDto) {
    return `This action updates a #${id} admin`;
  }

  remove(id: number) {
    return `This action removes a #${id} admin`;
  }

  async info() {
    return await this.adminModel.findOne({}).select('email phone -_id').exec();
  }
}
