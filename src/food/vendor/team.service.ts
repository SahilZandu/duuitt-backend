import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Team } from './entities/team.schema';
import mongoose, { Model } from 'mongoose';
import { role_with_permission } from 'src/common/vendor-roles';
import { getObjectId } from 'src/common/utilities/500';

@Injectable()
export class TeamService {
  constructor(
    @InjectModel(Team.name)
    private readonly teamModel: Model<Team>,
  ) {}
  async addTeamMember(createTeamDto, user_id) {
    //  console.log(createTeamDto)
    //  console.log(new mongoose.Types.ObjectId(createTeamDto.restaurant_id))
    createTeamDto.restaurant_id = new mongoose.Types.ObjectId(
      createTeamDto.restaurant_id,
    );
    createTeamDto.vendor_id = new mongoose.Types.ObjectId(user_id);
    const existed = await this.teamModel
      .findOne({
        $or: [{ email: createTeamDto.email }, { phone: createTeamDto.phone }],
      })
      .exec();
    if (existed) {
      return 'ALREADY_EXIST';
    } else {
      const data = new this.teamModel({ ...createTeamDto });
      return await data.save();
    }
  }
  async updateTeamMember(updateTeamDto, user_id) {
    updateTeamDto.restaurant_id = new mongoose.Types.ObjectId(
      updateTeamDto.restaurant_id,
    );

    updateTeamDto.vendor_id = new mongoose.Types.ObjectId(user_id);
    const data = await this.teamModel
      .findOne({
        $expr: {
          $and: [
            { $ne: ['$_id', updateTeamDto.team_member_id] },
            { $eq: ['vendor_id', updateTeamDto.team_member_id] },
            { $eq: ['$email', updateTeamDto.email] },
            { $eq: ['$phone', updateTeamDto.phone] },
          ],
        },
      })
      .exec();
    if (data) {
      return 'ALREADY_EXIST';
    }
    return await this.teamModel.findOneAndUpdate(
      {
        vendor_id: new mongoose.Types.ObjectId(user_id),
        restaurant_id: updateTeamDto.restaurant_id,
      },
      {
        $set: {
          ...updateTeamDto,
        },
      },
      {
        new: true,
      },
    );
  }
  async getTeamMember(body, user_id) {
    return await this.teamModel
      .findOne({
        _id: new mongoose.Types.ObjectId(body.team_member_id),
        restaurant_id: new mongoose.Types.ObjectId(body.restaurant_id),
        vendor_id: new mongoose.Types.ObjectId(user_id),
      })
      .exec();
  }

  async allTeamMember(restaurant_id, user_id) {
    return await this.teamModel
      .find({
        restaurant_id: new mongoose.Types.ObjectId(restaurant_id),
        //         "vendor_id":new mongoose.Types.ObjectId(user_id)
      })
      .sort({ createdAt: -1 })
      .exec();
  }

  async deleteTeamMember(body, user_id) {
    return await this.teamModel
      .deleteOne({
        _id: new mongoose.Types.ObjectId(body.team_member_id),
        restaurant_id: new mongoose.Types.ObjectId(body.restaurant_id),
        vendor_id: new mongoose.Types.ObjectId(user_id),
      })
      .exec();
  }
  async rolesWithPermissionList(restaurant_id) {
    return role_with_permission;
  }
  async activeInactiveTeamMember(team_member_id, is_active, vendor_id) {
    return await this.teamModel.findOneAndUpdate(
      {
        _id: getObjectId(team_member_id),
        vendor_id: getObjectId(vendor_id),
      },
      {
        is_active: is_active,
      },
      {
        new: true,
      },
    );
  }
}
