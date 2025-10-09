import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role } from './entities/role.entity';
import { Permission } from '../permission/entities/permission.entity';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { Admin } from 'src/admin/entities/admin.entity';

@Injectable()
export class RoleService {
  constructor(
    @InjectModel(Role.name) private roleModel: Model<Role>,
    @InjectModel(Permission.name) private permissionModel: Model<Permission>,
    @InjectModel(Admin.name) private readonly adminModel: Model<Admin>,
  ) {}

  async create(createRoleDto: CreateRoleDto): Promise<Role> {
    const existing = await this.roleModel.findOne({ name: createRoleDto.name });
    if (existing) {
      throw new BadRequestException('Role already exists');
    }

    let permissions = [];
    if (createRoleDto.permissions?.length) {
      permissions = await this.permissionModel.find({
        _id: { $in: createRoleDto.permissions },
      });
    }

    const role = new this.roleModel({
      name: createRoleDto.name,
      permissions: permissions.map((p) => p._id),
    });

    return role.save();
  }

  async findAll() {
    const roles = await this.roleModel.find().populate({
      path: 'permissions',
      model: 'Permission',
      select: 'name _id type',
    });

    // Group permissions by type for each role
    const rolesWithGroupedPermissions = roles.map((role) => {
      if (role.permissions && role.permissions.length > 0) {
        const groupedPermissions = role.permissions.reduce(
          (acc, permission) => {
            const type = permission.type || 'general'; // fallback to 'general' if type is undefined
            if (!acc[type]) {
              acc[type] = [];
            }
            acc[type].push(permission);
            return acc;
          },
          {},
        );

        return {
          ...role.toObject(),
          permissions: groupedPermissions,
        };
      }
      return role;
    });

    return rolesWithGroupedPermissions;
  }

  async edit(id: string) {
    const role = await this.roleModel.findById(id).populate({
      path: 'permissions',
      model: 'Permission',
      select: 'name _id type',
    });

    if (!role) {
      return {
        statusCode: 404,
        status: 'failure',
        message: 'Role not found',
      };
    }

    // Group permissions by type
    if (role.permissions && role.permissions.length > 0) {
      const groupedPermissions = role.permissions.reduce((acc, permission) => {
        const type = permission.type || 'general';
        if (!acc[type]) {
          acc[type] = [];
        }
        acc[type].push(permission);
        return acc;
      }, {});

      return {
        statusCode: 200,
        status: 'success',
        data: {
          ...role.toObject(),
          permissions: groupedPermissions,
        },
        message: 'Role fetched successfully',
      };
    }

    return {
      statusCode: 200,
      status: 'success',
      data: role,
      message: 'Role fetched successfully',
    };
  }

  async update(id: string, updateRoleDto: UpdateRoleDto) {
    const role = await this.roleModel.findById(id);
    if (!role) {
      return {
        statusCode: 404,
        status: 'failure',
        message: 'Role not found',
      };
    }

    // Check if name is being updated and if it already exists
    if (updateRoleDto.name) {
      const existing = await this.roleModel.findOne({
        name: updateRoleDto.name,
        _id: { $ne: id },
      });
      if (existing) {
        return {
          statusCode: 400,
          status: 'failure',
          message: 'Role name already exists',
        };
      }
    }

    // Update permissions if provided
    if (updateRoleDto.permissions) {
      const permissions = await this.permissionModel.find({
        _id: { $in: updateRoleDto.permissions },
      });
      role.permissions = permissions.map((p) => p._id) as any;
    }

    // Update other fields
    if (updateRoleDto.name) {
      role.name = updateRoleDto.name;
    }

    await role.save();

    return {
      statusCode: 200,
      status: 'success',
      message: 'Role updated successfully',
      data: role,
    };
  }

  async remove(id: string) {
    const role = await this.roleModel.findById(id);

    if (!role) {
      return {
        statusCode: 404,
        status: 'failure',
        message: 'Role not found',
      };
    }

    // 🔹 Empty the role field for all admins having this role
    await this.adminModel.updateMany(
      { role: id }, // assuming 'role' field stores role ID
      { $unset: { role: null, type: null } }, // remove the role reference
    );

    // 🔹 Delete the role itself
    await this.roleModel.deleteOne({ _id: id });

    return {
      statusCode: 200,
      status: 'success',
      message: 'Role deleted successfully and role field cleared in admins',
    };
  }
}
