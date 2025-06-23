import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Team } from './entities/team.schema';
import mongoose, { Model } from 'mongoose';
import { role_with_permission } from 'src/common/vendor-roles';
import { getObjectId } from 'src/common/utilities/500';
import { Vendor } from './entities/vendor.schema';

@Injectable()
export class TeamService {
  constructor(
    @InjectModel(Team.name)
    private readonly teamModel: Model<Team>,
    @InjectModel(Vendor.name)
    private readonly vendorModel: Model<Vendor>,
  ) {}
  // async addTeamMember(createTeamDto, user_id) {
  //   //  console.log(createTeamDto)
  //   //  console.log(new mongoose.Types.ObjectId(createTeamDto.restaurant_id))
  //   createTeamDto.restaurant_id = new mongoose.Types.ObjectId(
  //     createTeamDto.restaurant_id,
  //   );
  //   createTeamDto.vendor_id = new mongoose.Types.ObjectId(user_id);
  //   const existed = await this.teamModel
  //     .findOne({
  //       $or: [{ email: createTeamDto.email }, { phone: createTeamDto.phone }],
  //     })
  //     .exec();
  //   if (existed) {
  //     return 'ALREADY_EXIST';
  //   } else {
  //     const data = new this.teamModel({ ...createTeamDto });
  //     return await data.save();
  //   }
  // }
  async addTeamMember(createTeamDto, user_id) {
    createTeamDto.restaurant_id = new mongoose.Types.ObjectId(
      createTeamDto.restaurant_id,
    );
    createTeamDto.vendor_id = new mongoose.Types.ObjectId(user_id);

    // Check email in teamModel
    const emailInTeam = await this.teamModel.findOne({
      email: createTeamDto.email,
    });
    // Check email in vendor collection
    const emailInVendor = await this.vendorModel.findOne({
      email: createTeamDto.email,
    });

    if (emailInTeam || emailInVendor) {
      return 'EMAIL_EXISTS';
    }

    // Check phone in teamModel
    const phoneInTeam = await this.teamModel.findOne({
      phone: createTeamDto.phone,
    });
    // Check phone in vendor collection
    const phoneInVendor = await this.vendorModel.findOne({
      phone: createTeamDto.phone,
    });

    if (phoneInTeam || phoneInVendor) {
      return 'PHONE_EXISTS';
    }

    const data = new this.teamModel({ ...createTeamDto });
    return await data.save();
  }

  // async updateTeamMember(updateTeamDto, user_id) {
  //   updateTeamDto.restaurant_id = new mongoose.Types.ObjectId(
  //     updateTeamDto.restaurant_id,
  //   );

  //   updateTeamDto.vendor_id = new mongoose.Types.ObjectId(user_id);
  //   const data = await this.teamModel
  //     .findOne({
  //       $expr: {
  //         $and: [
  //           { $ne: ['$_id', updateTeamDto.team_member_id] },
  //           { $eq: ['vendor_id', updateTeamDto.team_member_id] },
  //           { $eq: ['$email', updateTeamDto.email] },
  //           { $eq: ['$phone', updateTeamDto.phone] },
  //         ],
  //       },
  //     })
  //     .exec();
  //   if (data) {
  //     return 'ALREADY_EXIST';
  //   }
  //   return await this.teamModel.findOneAndUpdate(
  //     {
  //       vendor_id: new mongoose.Types.ObjectId(user_id),
  //       restaurant_id: updateTeamDto.restaurant_id,
  //     },
  //     {
  //       $set: {
  //         ...updateTeamDto,
  //       },
  //     },
  //     {
  //       new: true,
  //     },
  //   );
  // }
  async updateTeamMember(updateTeamDto: any, user_id: string) {
    const teamMemberId = new mongoose.Types.ObjectId(
      updateTeamDto.team_member_id,
    );
    const restaurantId = new mongoose.Types.ObjectId(
      updateTeamDto.restaurant_id,
    );
    const vendorId = new mongoose.Types.ObjectId(user_id);

    const current = await this.teamModel.findOne({ _id: teamMemberId });
    if (!current) {
      return 'NOT_FOUND';
    }

    // 🔍 Check email duplication across team (excluding self)
    if (current.email !== updateTeamDto.email) {
      const emailExistsInTeam = await this.teamModel.findOne({
        _id: { $ne: teamMemberId },
        email: updateTeamDto.email,
      });

      const emailExistsInVendor = await this.vendorModel.findOne({
        email: updateTeamDto.email,
      });

      if (emailExistsInTeam || emailExistsInVendor) {
        return 'EMAIL_EXISTS';
      }
    }

    // 🔍 Check phone duplication across team (excluding self)
    if (current.phone !== updateTeamDto.phone) {
      const phoneExistsInTeam = await this.teamModel.findOne({
        _id: { $ne: teamMemberId },
        phone: updateTeamDto.phone,
      });

      const phoneExistsInVendor = await this.vendorModel.findOne({
        phone: updateTeamDto.phone,
      });

      if (phoneExistsInTeam || phoneExistsInVendor) {
        return 'PHONE_EXISTS';
      }
    }

    // ✅ Prepare update payload
    const updatePayload = {
      first_name: updateTeamDto.first_name,
      last_name: updateTeamDto.last_name,
      name: updateTeamDto.name,
      email: updateTeamDto.email,
      phone: updateTeamDto.phone,
      restaurant_id: restaurantId,
      vendor_id: vendorId,
      is_active: updateTeamDto.is_active ?? true,
      roles: updateTeamDto.roles,
      permissions: updateTeamDto.permissions,
      updated_at: new Date(),
    };

    const updated = await this.teamModel.findOneAndUpdate(
      {
        _id: teamMemberId,
        vendor_id: vendorId,
        restaurant_id: restaurantId,
      },
      { $set: updatePayload },
      { new: true },
    );

    return updated;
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
